// BattleLingo Learn — page behaviour. No frameworks, no network calls.
(function () {
  "use strict";

  function t(key, vars) {
    return window.BLI18N ? window.BLI18N.t(key, vars) : "";
  }

  /* ---- mini quiz ---- */
  function setupQuiz(quiz) {
    var buttons = Array.prototype.slice.call(quiz.querySelectorAll(".opt"));
    var feedback = quiz.querySelector(".quiz-feedback");
    var reset = quiz.querySelector("[data-quiz-reset]");
    if (!buttons.length || !feedback) return;
    var answered = false;

    function show(el, message, tone) {
      el.textContent = message;
      el.classList.remove("ok", "bad");
      if (tone) el.classList.add(tone);
    }

    function idle() {
      show(feedback, t("lesson.quizPrompt"), null);
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (answered) return;
        answered = true;
        var isRight = btn.dataset.correct === "true";
        buttons.forEach(function (other) {
          other.disabled = true;
          if (other.dataset.correct === "true") {
            other.classList.add("is-correct");
            var mark = other.querySelector(".mark");
            if (mark) mark.textContent = "✓";
          }
        });
        if (!isRight) {
          btn.classList.add("is-wrong");
          btn.classList.add("is-dim");
          var wrongMark = btn.querySelector(".mark");
          if (wrongMark) wrongMark.textContent = "✕";
        }
        var explanation = quiz.querySelector(".quiz-explain");
        // the choice feedback already opens with a verdict word; strip it so the
        // final message reads "Correct. <reason>" once, not twice
        var text = (btn.dataset.feedback || "").replace(/^(Right|Correct|Yes)\.\s*/i, "");
        // a right answer already carries its reason; the full explanation is for
        // the learner who picked the wrong one
        if (!isRight && explanation && explanation.dataset.text) {
          text += " " + explanation.dataset.text;
        }
        show(feedback, (isRight ? t("lesson.appCorrect") : t("lesson.appNotQuite")) + text, isRight ? "ok" : "bad");
        if (reset) {
          reset.hidden = false;
          reset.focus({ preventScroll: true });
        }
      });
    });

    if (reset) {
      reset.addEventListener("click", function () {
        answered = false;
        buttons.forEach(function (btn) {
          btn.disabled = false;
          btn.classList.remove("is-correct", "is-wrong", "is-dim");
          var mark = btn.querySelector(".mark");
          if (mark) mark.textContent = "";
        });
        show(feedback, t("lesson.quizPrompt"), null);
        reset.hidden = true;
        buttons[0].focus({ preventScroll: true });
      });
    }

    quiz.addEventListener("bl:lang-refresh", function () {
      if (!answered) idle();
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-quiz]"), setupQuiz);

  /* ---- lesson filter ---- */
  var input = document.getElementById("lesson-search");
  if (input) {
    var cards = Array.prototype.slice.call(document.querySelectorAll("[data-lesson-card]"));
    var count = document.getElementById("lesson-count");
    var empty = document.getElementById("lesson-empty");
    var total = cards.length;

    function apply() {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (card) {
        var haystack = (card.dataset.keywords || "").toLowerCase() + " " + card.textContent.toLowerCase();
        var hit = !q || haystack.indexOf(q) !== -1;
        card.hidden = !hit;
        if (hit) shown += 1;
      });
      if (count) {
        count.textContent = q
          ? t("index.lessonCountFiltered", { shown: shown, total: total })
          : t("index.lessonCount", { n: total });
      }
      if (empty) empty.hidden = shown !== 0;
    }

    input.addEventListener("input", apply);
    apply();

    document.addEventListener("bl:lang", function () {
      input.placeholder = t("index.searchPlaceholder");
      apply();
    });
  }

  /* a language switch re-reads every string that JavaScript wrote itself */
  document.addEventListener("bl:lang", function () {
    Array.prototype.forEach.call(document.querySelectorAll("[data-quiz]"), function (quiz) {
      quiz.dispatchEvent(new CustomEvent("bl:lang-refresh"));
    });
  });
})();
