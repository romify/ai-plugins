---
name: romify-sign-in
description: "Use to sign in, log in, connect Romify, check who is signed in or which Romify account or organization is connected, switch accounts or organizations, sign out, log out, disconnect Romify, or revoke this app’s Romify access."
metadata:
  version: "0.1.24"
---

1. Call romify_get_principal to check the connection. If not connected or Romify rejects the sign-in, tell the user to sign in to Romify through this app’s connector or app settings. Never ask for a password, code or credentials and never sign in for the user.
2. Say who is signed in, the Romify organization, their role and their permissions in event-team terms. Use “sign in”, “sign out”, “Romify connection” and “permissions”. Leave all protocol names, permission identifiers and error codes out of replies. Do not start workspace setup for these requests.
3. Only on a request to sign out, disconnect, revoke this connection or switch accounts or organizations, first say that all chats using this same Romify connection in this app will be signed out. Then call romify_sign_out and report the result. On success, discard the old credentials and explain that signing in again through the app’s Romify connector settings creates a new connection. If you cannot complete sign-out, say so plainly and point the user to the app’s settings to check the connection.
4. To switch, ask the user to sign in again there as their other Romify user. Do not claim the switch is complete until romify_get_principal on the new connection confirms it.
