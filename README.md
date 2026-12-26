# EgoMimic: Human Motion Tracking with Ego View

[Project page](https://level999-09.github.io/EgoMimic-page/)

Run `python3 serve.py` and visit http://localhost:8000/ to preview the page with HTTP Range support.

## Files

- `index.html` contains the authors, abstract, project video, demo cards and shared playback controls.
- `assets/css/site.css` and `assets/js/site.js` provide layout, scroll effects and player behavior.
- `assets/media/showreel.mp4` loops silently above the abstract.
- `assets/media/overview.mp4` is the v8 project video with music and native playback controls.
- `collection_v2/` contains 13 compressed MuJoCo clips in four groups. Posters are in `assets/media/c2/`.
- `assets/media/demo/` contains eight silent G1 clips. Each MP4 has a matching JPEG poster made from the processed footage.

Keep raw recordings and editing projects outside the web root. When replacing a demo, remove the audio stream, cover visible faces throughout the shot, and regenerate the poster from the final clip. Update the duration and caption in the corresponding figure.
