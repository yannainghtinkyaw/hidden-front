# Hidden Front

A 2-player online war game. Each player builds a hidden base, then hunts for the enemy HQ.
No build step and no npm packages.

## Put it online with Vercel

1. Unzip, then upload all files to a new GitHub repository. Keep `api/game.js` inside the `api` folder.
2. In Vercel: Add New > Project > import the repository > Deploy. Leave every setting as it is (Framework: Other).
3. In the Vercel project: Storage > add **Upstash for Redis** (it has a free plan) and connect it to this project.
4. Deployments > open the latest one > Redeploy.

Practice against the computer works after step 2. Online rooms work after step 4.

The game reads `KV_REST_API_URL` + `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.

## Test on a computer

`node dev.js`, then open http://localhost:3000 in two windows. No database needed.

## Files

- `engine.js`: all rules, prices, health and damage. Change numbers here.
- `art.js`: drawings of buildings and units.
- `app.js`, `index.html`: screens.
- `api/game.js`: online rooms. The enemy base stays on the server, so players cannot peek at it.
