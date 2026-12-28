<h1	align="center">MCP</h1>

Personal MCP server. Created because Gemini now supports
custom MCP servers, meaning that i can use it from my
phone and Google Home.

## OAuth

`/mcp` requires a Bearer token. Clients (Gemini, Raycast) are registered by hand
and log in via `/authorize`, where the browser asks for the owner's
username/password (HTTP Basic). Discovery lives at
`/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`.

The issuer is derived from each request (`<proto>://<host>`, the MCP resource is `<issuer>/mcp`).
Behind a proxy (ngrok, Traefik) it comes from `X-Forwarded-Proto` / `X-Forwarded-Host`, so the
proxy must set them. Check with `curl https://<host>/.well-known/oauth-protected-resource`.

| Env var | Description |
|---|---|
| `CONFIG` | Path to the JSON config file (see below) |
| `OAUTH_OWNER_USERNAME` / `OAUTH_OWNER_PASSWORD` | Credentials for the browser login prompt |
| `OAUTH_SIGNING_SECRET` | HMAC key for access tokens |

Clients live in the config file (validated at startup):

```json
{
	"oauth": {
		"resource_name": "Jo's MCP",
		"clients": [
			{ "client_id": "gemini", "client_secret": "...", "redirect_uris": ["https://..."] }
		]
	}
}
```

Access tokens never expire. Revoke one app by removing it from the config's clients,
or all of them by rotating `OAUTH_SIGNING_SECRET`.
