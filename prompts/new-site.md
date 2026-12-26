# Prompt: create a new site

Copy everything below into your agent, inside an empty repository.

---

Create a website for me with Ochra (https://github.com/wwj1978/ochra), to be hosted on Cloudflare Pages.

1. Check that Node 24 or newer is available. If not, tell me and stop.
2. Run: `npm exec --yes --package=https://github.com/wwj1978/ochra/archive/refs/tags/v1.0.0-alpha.2.tar.gz -- ochra init .`
   If it reports existing files, ask me what to do. Do not delete anything on your own.
3. Run `npm install`, then read `node_modules/@wwj1978/ochra/docs/agent-guide.md` and follow it.

Ask me before you push, publish, or change DNS.
