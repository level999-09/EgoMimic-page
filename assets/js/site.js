/* EgoMimic project page — scroll reveal, video players. No dependencies. */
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
    var allVideos = document.querySelectorAll(".player-video, .overview-video");
    allVideos.forEach(function (video) {
      video.addEventListener("play", function () {
        allVideos.forEach(function (v) { if (v !== video && !v.paused) v.pause(); });
      });
    });
    var controls = document.getElementById("player-controls");

    roots.forEach(function (root) {
      var video = root.querySelector("video");
      if (!video) return;
      root.appendChild(controls.content.cloneNode(true));
      video.controls = false;
      var hit = root.querySelector(".player-hit");
      var btn = root.querySelector(".pbtn");
      var seek = root.querySelector(".pseek");
      var time = root.querySelector(".ptime");
      var title = root.getAttribute("data-title") || "video";
      var duration = parseFloat(root.getAttribute("data-duration")) || 0;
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

  /* ---------- sideways-scrolling clip rows (Normal / Face to face / Multi-view) ---------- */
  function initCarousels() {
    var rows = Array.prototype.slice.call(document.querySelectorAll("[data-carousel]"));
    rows.forEach(function (row) {
      var track = row.querySelector("[data-track]");
      if (!track) return;
      var slides = Array.prototype.slice.call(track.querySelectorAll(".rcard"));
      var pager = row.querySelector("[data-pager]");
      var prev = row.querySelector("[data-prev]");
      var next = row.querySelector("[data-next]");
      var ctl = row.querySelector(".row-ctl");
      var index = 0;
      var raf = 0;

      slides.forEach(function (s, i) {
        s.setAttribute("aria-label", (i + 1) + " of " + slides.length);
      });
      if (slides.length < 2) {
        track.classList.add("is-single");
        if (ctl) ctl.hidden = true;
        return;
      }
      track.setAttribute("tabindex", "0");

      var dots = slides.map(function (_, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "dot";
        b.setAttribute("aria-label", "Go to clip " + (i + 1));
        b.innerHTML = "<i></i>";
        b.addEventListener("click", function () { go(i); });
        if (pager) pager.appendChild(b);
        return b;
      });

      /* scroll position that puts slide i in the exact centre of the track */
      function targetLeft(i) {
        var tr = track.getBoundingClientRect();
        var sr = slides[i].getBoundingClientRect();
        var delta = (sr.left + sr.width / 2) - (tr.left + tr.width / 2);
        var max = Math.max(0, track.scrollWidth - track.clientWidth);
        return Math.max(0, Math.min(max, track.scrollLeft + delta));
      }
      function setActive(i) {
        index = i;
        dots.forEach(function (d, k) {
          d.classList.toggle("on", k === i);
          if (k === i) d.setAttribute("aria-current", "true");
          else d.removeAttribute("aria-current");
        });
        if (prev) prev.disabled = i === 0;
        if (next) next.disabled = i === slides.length - 1;
      }
      function go(i) {
        i = Math.max(0, Math.min(slides.length - 1, i));
        track.scrollTo({ left: targetLeft(i), behavior: reduce.matches ? "auto" : "smooth" });
      }
      function measure() {
        var sl = track.scrollLeft, best = 0, bd = Infinity;
        slides.forEach(function (s, i) {
          var d = Math.abs(targetLeft(i) - sl);
          if (d < bd) { bd = d; best = i; }
        });
        setActive(best);
      }

      if (prev) prev.addEventListener("click", function () { go(index - 1); });
      if (next) next.addEventListener("click", function () { go(index + 1); });
      track.addEventListener("scroll", function () {
        if (raf) return;
        raf = requestAnimationFrame(function () { raf = 0; measure(); });
      }, { passive: true });
      track.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
        else if (e.key === "Home") { e.preventDefault(); go(0); }
        else if (e.key === "End") { e.preventDefault(); go(slides.length - 1); }
      });
      window.addEventListener("resize", function () {
        if (raf) return;
        raf = requestAnimationFrame(function () { raf = 0; measure(); });
      });

      setActive(0);
    });
  }

  function boot() {
    // Show a still only if autoplay fails, so it never flashes before the white fade.
    var reel = document.querySelector(".showreel");
    if (reel && reel.paused) {
      reel.play().catch(function (error) {
        if (error.name !== "AbortError") reel.poster = reel.dataset.poster;
      });
    }
    initReveal();
    initPlayers();
    initCarousels();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
