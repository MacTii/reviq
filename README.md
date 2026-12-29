<div align="center">

<img src="src/Reviq.API/wwwroot/favicon.svg" width="88" alt="Reviq logo">

# Reviq

**Self-hosted AI code review for snippets, local git repositories and pull requests.**

Runs offline with a local model, or with your own Claude, OpenAI, Groq or OpenRouter key.

[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/download)
[![SQLite](https://img.shields.io/badge/SQLite-storage-003B57?logo=sqlite&logoColor=white)](docs/ARCHITECTURE.md#tech-stack)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/MacTii/reviq)](https://github.com/MacTii/reviq/commits/master)
[![Issues](https://img.shields.io/github/issues/MacTii/reviq)](https://github.com/MacTii/reviq/issues)
[![Stars](https://img.shields.io/github/stars/MacTii/reviq)](https://github.com/MacTii/reviq/stargazers)

[Quick start](#quick-start) ·
[AI providers](#ai-providers) ·
[Pull request reviews](#pull-request-reviews) ·
[Configuration](#configuration) ·
[Architecture](docs/ARCHITECTURE.md)

<img src="docs/screenshots/review.png" width="860" alt="Review of a C# class: score, issues by severity and a suggested fix shown as a before/after diff">

</div>

## Features

- **Scored reviews.** Every file gets a score out of 100, with issues marked Critical, Warning or Info and a before/after fix where it helps.
- **Local repositories.** Review the last commit, everything since your last push, uncommitted changes or the whole repo.
- **Pull requests.** A GitHub or GitLab webhook posts the review as a comment and sets a commit status.
- **Offline mode.** Download a model from Hugging Face inside the app, and your code never leaves your machine.
- **Seven providers.** Switch between local and cloud models from the UI, without a restart.
- **History and export.** Past reviews are stored in SQLite and can be saved as HTML or PDF.
- **English and Polish UI.**

## Quick start

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download), and `git` on your PATH to review local repositories.

```bash
git clone https://github.com/MacTii/reviq.git
cd reviq/src/Reviq.API
dotnet run
```

Open <http://localhost:5000>. If no model is installed yet, Reviq opens the model manager, where you can download one and start reviewing.

## Screenshots

| Repository review | Local models |
|---|---|
| ![Review of the last commit in a repository](docs/screenshots/repository.png) | ![Model manager with recommended models and Hugging Face search](docs/screenshots/local-models.png) |

![History of past reviews with their scores](docs/screenshots/history.png)

## AI providers

| Provider | Runs | Setup |
|---|---|---|
| Local AI | In the app | Download a `.gguf` model from the UI |
| Ollama | On your machine | Start Ollama (`localhost:11434`) |
| LM Studio | On your machine | Start its server (`localhost:1234`) |
| Claude | Cloud | `AI__Claude__ApiKey` |
| OpenAI | Cloud | `AI__OpenAI__ApiKey` |
| Groq | Cloud | `AI__Groq__ApiKey` |
| OpenRouter | Cloud | `AI__OpenRouter__ApiKey` |

Set API keys as environment variables, so they don't end up in a commit:

```bash
# Linux, macOS
export AI__Claude__ApiKey="your-key"

# PowerShell
$env:AI__Claude__ApiKey = "your-key"
```

Restart the app and pick the provider in the top right corner.

> [!NOTE]
> With a cloud provider, the code you review is sent to that provider. Use Local AI, Ollama or LM Studio to keep it on your machine.

## Pull request reviews

1. Set the access token and a webhook secret of your choice:

   | | GitHub | GitLab |
   |---|---|---|
   | Token | `Git__GitHub__Token` | `Git__GitLab__Token` |
   | Secret | `Git__GitHub__WebhookSecret` | `Git__GitLab__WebhookSecret` |

2. Add a webhook in the repository settings:

   | | GitHub | GitLab |
   |---|---|---|
   | URL | `https://<your-server>/api/webhook/github` | `https://<your-server>/api/webhook/gitlab` |
   | Events | Pull requests | Merge request events |
   | Content type | `application/json` | |
   | Secret | The secret from step 1 | The secret from step 1 |

3. Open a pull request. Reviq reviews up to 10 changed files, posts a comment and marks the commit as passed when the average score is at least 70.

GitHub or GitLab must be able to reach the server. For local testing, use a tunnel such as [ngrok](https://ngrok.com).

> [!WARNING]
> Without a webhook secret, Reviq accepts requests from anyone who knows the URL.

## Configuration

Settings live in [`src/Reviq.API/appsettings.json`](src/Reviq.API/appsettings.json). Each one can be overridden with an environment variable, with `__` in place of `:`.

| Setting | Default | Description |
|---|---|---|
| `Urls` | `http://localhost:5000` | Address the app listens on |
| `ConnectionStrings:Default` | `Data Source=reviq.db` | SQLite database |
| `Security:ApiKey` | empty | When set, the API requires this key and the UI asks for it |
| `Cors:AllowedOrigins` | `http://localhost:5000` | Origins allowed to call the API |
| `LocalAI:ModelsDir` | `Models` | Folder for downloaded models |
| `Ollama:TimeoutMinutes` | `15` | Time limit for a single Ollama review |
| `AI:<Provider>:DefaultModel` | varies | Model selected on startup |

> [!IMPORTANT]
> Reviq can read any git repository on the machine it runs on. Set `Security:ApiKey` before exposing it to a network.

## Development

```bash
dotnet build
dotnet test
```

Run both from the repository root. With `dotnet run`, Swagger is available at <http://localhost:5000/swagger>.

The backend is ASP.NET Core in four Clean Architecture layers, and the frontend is plain JavaScript modules without a build step. Project layout, design decisions and known limitations are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Found a bug or have an idea? [Open an issue](https://github.com/MacTii/reviq/issues).

## License

Released under the [MIT License](LICENSE).
