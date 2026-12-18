# EgoMimic: Human Motion Tracking with Ego View

Project page for **EgoMimic** — first-person humanoid motion tracking with an ego-view camera and a SuperMimic-trained policy.

**Live page:** https://level999-09.github.io/EgoMimic-page/

## Structure

| Path | What it is |
|---|---|
| `index.html` | The whole project page (hero + abstract, MuJoCo Simulation clips, Demo grid) |
| `assets/` | Stylesheet, player/reveal script, poster frames |
| `sim/` | Wide 8:3 MuJoCo comparison clips (human reference · SONIC · EgoMimic) |
| `demo/` | Four real-robot demo clips (`*-blurred2.mp4`, faces covered) |
| `serve.py` | Optional local preview server with HTTP Range support |

Only the files the page actually uses are tracked in git; original and older video renders stay on the local machine (see `.gitignore`).

## Preview locally

```bash
python3 serve.py      # http://localhost:8000/index.html
```

or simply open `index.html` in a browser.
