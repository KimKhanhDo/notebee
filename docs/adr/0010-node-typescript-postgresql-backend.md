# The backend uses Node.js, TypeScript and PostgreSQL

[ADR 0004](0004-contract-first-build-order.md) left the backend's technology open. It is now chosen: Node.js with TypeScript, a PostgreSQL database, and Docker to run both the same way on a laptop and in the automatic checks.

- **TypeScript** is already the frontend's language, so one person can work on both sides without switching.
- **PostgreSQL** suits the data, which is full of links: learners own lessons, lessons have words, words have questions, and questions have each learner's answers. Reviews and the dashboard ask questions across all of these at once.
- **Docker** means that a new person starts the database and the backend with the same versions as everyone else, instead of installing each by hand.

**Considered:**
- A backend in another language, such as Python or Java: works well too, but adds a second language and set of tools to a small project.
- A document database, such as MongoDB: the lesson content would fit, but questions across lessons, words and answers are harder to ask.

**Consequences:**
- The frontend and the backend still share no code. They agree only through the API contract, even though both use TypeScript.
- Docker is needed to run the backend. The frontend alone still runs without it, on the mock API.
- Where the app is hosted is not decided here.
