package server

import (
	"testing"

	"github.com/google/uuid"
	"github.com/mapagmataas1331/ma/services/api/internal/store"
)

// A sign-out may clear this account's push endpoint on this device, and nothing else: the same
// account on another device keeps its notifications.
func TestPushScopeFor(t *testing.T) {
	user := uuid.New()
	device := uuid.New()

	t.Run("scopes to the signed-in device", func(t *testing.T) {
		scope, ok := pushScopeFor(principal{User: store.User{ID: user}, Device: &device})
		if !ok {
			t.Fatal("expected a scope")
		}
		if scope.userID != user {
			t.Fatalf("user %v want %v", scope.userID, user)
		}
		if scope.deviceID == nil || *scope.deviceID != device {
			t.Fatalf("device %v want %v", scope.deviceID, device)
		}
	})

	t.Run("falls back to the device-less rows", func(t *testing.T) {
		scope, ok := pushScopeFor(principal{User: store.User{ID: user}})
		if !ok {
			t.Fatal("expected a scope")
		}
		if scope.deviceID != nil {
			t.Fatalf("device %v want nil", scope.deviceID)
		}
	})

	t.Run("refuses an unknown account", func(t *testing.T) {
		if _, ok := pushScopeFor(principal{}); ok {
			t.Fatal("an empty session must not clear anyone's endpoints")
		}
	})
}
