# 0289. A session has an idle timeout and an absolute lifetime, and the MCP and judge prompts carry their own guards

A site session is refused after `SESSION_IDLE_DAYS` (30) without a renewal or `SESSION_ABSOLUTE_DAYS` (180)
since it opened, whichever comes first. Every MCP tool result ends with the quoted-material note. Signed-in
MCP calls are also counted per account, signed-out lookups per address, and `retrieve_facts` and the support
check spend a lookup allowance. The support judge sees a source's title and authors inside the quoted block.

Date: 2026-12-19. Status: accepted (the security audit of 19 December 2026).

## Context

Sessions lasted a year and renewal had no end. A client that dropped the server instructions saw tool
results with no marking, one grant could be multiplied into many allowances, and a source title reached the
judge as tag metadata.

## Choice

Both limits are settings, read when a session is checked. The 30 and 180 day defaults replace the year of
decision 0172 as the effective bound; the token's own expiry is unchanged. Roles that need two-step sign-in
share them for now.

## Follows

An account signed in for longer than 180 days signs in again. `docs/CORE_API.md` lists `mcp_account_attempt`.

The page policy allows these hosts beyond the site's own: accounts.google.com/gsi/ and challenges.cloudflare.com (scripts, styles, frames), fonts.googleapis.com (style-src, the craft pages' font stylesheet), fonts.gstatic.com (font-src, the font files), the media bucket and the ElevenLabs LiveKit hosts (connect-src). script-src carries 'wasm-unsafe-eval' for the meshopt decoder the 3D scans use.
