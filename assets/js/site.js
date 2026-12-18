/* EgoMimic project page — scroll reveal and video players. No dependencies. */
(function () {
  "use strict";

  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  /* ---------- scroll reveal ---------- */
  function initReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll(".rv"));
    if (!els.length) return;
    if (!("IntersectionObserver" in window) || reduce.matches) {
      els.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- time formatting (rounded, so captions match the player's total time) ---------- */
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* ---------- video players ---------- */
  function initPlayers() {
    var roots = Array.prototype.slice.call(document.querySelectorAll("[data-player]"));
    if (!roots.length) return;
    var allVideos = roots.map(function (r) { return r.querySelector("video"); }).filter(Boolean);

    roots.forEach(function (root) {
      var video = root.querySelector("video");
      if (!video) return;
      var hit = root.querySelector(".player-hit");
      var btn = root.querySelector(".pbtn");
      var seek = root.querySelector(".pseek");
      var time = root.querySelector(".ptime");
      var title = root.getAttribute("data-title") || "video";
      var duration = parseFloat(root.getAttribute("data-duration")) || 131.34;
      var scrubbing = false;

      function label(state) {
        var verb = state === "playing" ? "Pause" : (state === "ended" ? "Replay" : "Play");
        if (hit) hit.setAttribute("aria-label", verb + " video: " + title);
        if (btn) btn.setAttribute("aria-label", verb + " video");
      }

      function state(name) {
        root.classList.toggle("is-playing", name === "playing");
        root.classList.toggle("is-paused", name === "paused");
        root.classList.toggle("is-ended", name === "ended");
        label(name);
      }

      function currentDuration() {
        return (isFinite(video.duration) && video.duration > 0) ? video.duration : duration;
      }

      function sync() {
        var d = currentDuration();
        var cur = Math.min(video.currentTime || 0, d);
        var p = d > 0 ? cur / d : 0;
        root.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(4));
        if (!scrubbing && seek) seek.value = String(cur);
        if (time) time.textContent = fmtTime(cur) + " / " + fmtTime(d);
        if (seek) seek.setAttribute("aria-valuetext", fmtTime(cur) + " of " + fmtTime(d));
      }

      function toggle() {
        if (video.paused || video.ended) {
          if (video.ended) video.currentTime = 0;
          var pr = video.play();
          if (pr && typeof pr.catch === "function") {
            pr.catch(function (err) {
              /* AbortError just means a pause interrupted a pending play() */
              if (!err || err.name !== "AbortError") {
                if (video.readyState === 0) root.classList.add("is-error");
                root.classList.remove("is-playing");
                label("paused");
              }
            });
          }
        } else {
          video.pause();
        }
      }

      if (hit) hit.addEventListener("click", toggle);
      if (btn) btn.addEventListener("click", toggle);

      video.addEventListener("play", function () {
        /* only one clip plays at a time */
        allVideos.forEach(function (v) { if (v !== video && !v.paused) v.pause(); });
        state("playing");
      });
      video.addEventListener("pause", function () {
        if (!video.ended) state("paused");
      });
      video.addEventListener("ended", function () {
        state("ended");
        sync();
      });
      video.addEventListener("timeupdate", sync);
      video.addEventListener("seeked", sync);
      video.addEventListener("loadedmetadata", function () {
        if (isFinite(video.duration) && video.duration > 0) {
          duration = video.duration;
          if (seek) seek.max = String(duration);
          var fig = root.closest ? root.closest("figure") : null;
          var meta = fig ? fig.querySelector(".cap-meta") : null;
          if (meta) meta.textContent = fmtTime(duration);
        }
        sync();
      });
      video.addEventListener("error", function () {
        root.classList.add("is-error");
        if (hit) hit.setAttribute("aria-label", "Video unavailable");
      });

      if (seek) {
        seek.max = String(duration);
        seek.addEventListener("input", function () {
          scrubbing = true;
          var t = parseFloat(seek.value) || 0;
          var d = currentDuration();
          try { video.currentTime = Math.max(0, Math.min(t, Math.max(0, d - 0.05))); } catch (e) {}
          sync();
        });
        var release = function () { scrubbing = false; sync(); };
        seek.addEventListener("change", release);
        seek.addEventListener("pointerup", release);
        seek.addEventListener("pointercancel", release);
        seek.addEventListener("blur", release);
      }

      state("idle");
      sync();
    });
  }

  function boot() {
    initReveal();
    initPlayers();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
