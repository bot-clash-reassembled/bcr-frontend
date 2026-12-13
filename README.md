# BCR Frontend

Frontend of Bot Clash: Reassembled (BCR) provides UI for bot design, viewing battles and leaderboards.

## Architecture

Primary components of tech stack:
- Node.js 24.x
- TypeScript
- React + React Router

Overall code structure is component based with following core components:
- `App`: entrypoint component
- `Init`: initialization of app state
- `Login`: login via Telegram
- `UserInfo`: minimal info about current user + logout
- `Designer`: big piece covering bot design
- `BattleSimulator`: another big piece covering simulating & replay battles
- `BattleList`: past battles browsing

## How to Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the development server:
   ```bash
   npm run dev
   ```
   The frontend application will be available at `http://localhost:3000`.

Frontend expects [backend](https://github.com/bot-clash-reassembled/bcr-backend) to run at localhost port 8000 to work.

## Unit Tests

Run `npm test` for a single run or `npm run test:watch` while developing. Tests use Vitest, React Testing Library, and jsdom; API calls and browser navigation are mocked, so no backend or TLS certificates are required.

## TLS Setup

To make Telegram auth work we have to serve frontend via TLS on a domain "dev.bcr.local". 
To make that happen:
1. Add "dev.bcr.local" to `/etc/hosts` and point to 127.0.0.1
2. Use `mkcert` to:
   1. Set up local CA by `mkcert -install`
   2. Issue certificate for "dev.bcr.local" by `mkcert dev.bcr.local`
3. Put cert + key into `vite-tls` folder
4. Tunnel 443 port to 3000 via SSH for example: `sudo ssh -N -L localhost:443:localhost:3000 %your user name%@localhost`

## CI and Docker image publishing

GitHub Actions runs the tests on pushes to `main` and on all tag pushes.
Docker images are built and published to Docker Hub, after the tests pass, only for version tags in the form `vX.Y` or `vX.Y.Z` (for example, `v1.2` or `v1.2.3`).
Version components must be non-negative integers without leading zeroes.

Docker Hub repo is [here](https://hub.docker.com/repository/docker/denatwrk/bcr-frontend/tags).
