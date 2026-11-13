package server

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"strconv"

	webpush "github.com/SherClockHolmes/webpush-go"
	"github.com/google/uuid"
)

// pushSubscriptionGone marks an endpoint the push service no longer accepts. Apple retires the
// endpoint behind a subscription when it rotates the push token; without this marker the client
// keeps re-registering the retired endpoint and every later push fails for good.
const pushSubscriptionGone = "gone"

/**
 * Wake a user's devices with a push. Runs off the caller's goroutine: the HTTPS round trip to
 * the push service is slow, and the WebSocket read loop must not stall behind it.
 */
func (a *App) pushMailboxAsync(ctx context.Context, user uuid.UUID, count int) {
	if a.Cfg.VAPIDPublic == "" || a.Cfg.VAPIDPrivate == "" {
		return
	}
	detached := context.WithoutCancel(ctx)
	go func() {
		defer func() {
			if rec := recover(); rec != nil {
				slog.Error("push panic", "user", user, "err", rec)
			}
		}()
		a.pushMailbox(detached, user, count)
	}()
}

func (a *App) pushMailbox(ctx context.Context, user uuid.UUID, count int) {
	if a.Cfg.VAPIDPublic == "" || a.Cfg.VAPIDPrivate == "" {
		return
	}
	rows, err := a.DB.Pool.Query(ctx, `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id=$1 AND last_error<>$2`, user, pushSubscriptionGone)
	if err != nil {
		slog.Warn("push lookup", "user", user, "err", err)
		return
	}
	type target struct{ endpoint, p256dh, auth string }
	var targets []target
	for rows.Next() {
		var t target
		if err := rows.Scan(&t.endpoint, &t.p256dh, &t.auth); err != nil {
			continue
		}
		targets = append(targets, t)
	}
	rows.Close()
	if len(targets) == 0 {
		return
	}
	payload, _ := json.Marshal(map[string]any{"t": "mailbox", "n": count})
	for _, t := range targets {
		a.sendPush(ctx, user, t.endpoint, t.p256dh, t.auth, payload)
	}
}

func (a *App) sendPush(ctx context.Context, user uuid.UUID, endpoint, p256dh, auth string, payload []byte) {
	resp, err := webpush.SendNotification(payload, &webpush.Subscription{Endpoint: endpoint, Keys: webpush.Keys{P256dh: p256dh, Auth: auth}}, &webpush.Options{
		Subscriber:      a.Cfg.VAPIDSubject,
		VAPIDPublicKey:  a.Cfg.VAPIDPublic,
		VAPIDPrivateKey: a.Cfg.VAPIDPrivate,
		TTL:             86400,
		Urgency:         webpush.UrgencyHigh,
		Topic:           "ma-mail",
	})
	if err != nil {
		slog.Warn("push send", "user", user, "err", err)
		a.markPushError(ctx, endpoint, "send-failed")
		return
	}
	_, _ = io.Copy(io.Discard, resp.Body)
	_ = resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusOK, http.StatusCreated, http.StatusAccepted:
		a.markPushError(ctx, endpoint, "")
	case http.StatusNotFound, http.StatusGone:
		// The endpoint is retired. Flag it so the next registration tells the client to resubscribe
		// instead of handing back an endpoint that can never be delivered to.
		slog.Info("push endpoint retired", "user", user, "status", resp.StatusCode)
		a.markPushError(ctx, endpoint, pushSubscriptionGone)
	default:
		slog.Warn("push rejected", "user", user, "status", resp.StatusCode)
		a.markPushError(ctx, endpoint, "status-"+strconv.Itoa(resp.StatusCode))
	}
}

/** Remember why the last delivery to this endpoint failed, so a dead one can be told apart. */
func (a *App) markPushError(ctx context.Context, endpoint, reason string) {
	if reason == "" {
		_, _ = a.DB.Pool.Exec(ctx, `UPDATE push_subscriptions SET last_error='' WHERE endpoint=$1`, endpoint)
		return
	}
	_, _ = a.DB.Pool.Exec(ctx, `UPDATE push_subscriptions SET last_error=$2, expires_at=now() WHERE endpoint=$1`, endpoint, reason)
}

/**
 * Stop this device from being a push target for an account. Called when the device signs out: a
 * message for a signed-out account must not raise a notification on it. Only this device's
 * endpoint goes, so the account's other devices keep their notifications.
 */
func (a *App) dropPushSubscriptions(ctx context.Context, p principal) {
	scope, ok := pushScopeFor(p)
	if !ok {
		return
	}
	if scope.deviceID != nil {
		_, _ = a.DB.Pool.Exec(ctx, `DELETE FROM push_subscriptions WHERE user_id=$1 AND device_id=$2`, scope.userID, *scope.deviceID)
		return
	}
	_, _ = a.DB.Pool.Exec(ctx, `DELETE FROM push_subscriptions WHERE user_id=$1 AND device_id IS NULL`, scope.userID)
}

/** pushScope is the set of rows a sign-out may clear: one account, on one device. */
type pushScope struct {
	userID   uuid.UUID
	deviceID *uuid.UUID
}

/** pushScopeFor refuses an empty account: an unknown session must not clear anyone's endpoints. */
func pushScopeFor(p principal) (pushScope, bool) {
	if p.User.ID == uuid.Nil {
		return pushScope{}, false
	}
	return pushScope{userID: p.User.ID, deviceID: p.Device}, true
}
