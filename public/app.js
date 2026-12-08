// BattleLingo Learn — page behaviour. No frameworks, no network calls.
(function () {
  "use strict";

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
        show(feedback, (isRight ? "Correct. " : "Not quite. ") + text, isRight ? "ok" : "bad");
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
        show(feedback, "Pick the answer you think fits.", null);
        reset.hidden = true;
        buttons[0].focus({ preventScroll: true });
      });
    }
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
        count.textContent = q ? shown + " of " + total + " lessons" : total + " lessons";
      }
      if (empty) empty.hidden = shown !== 0;
    }

    input.addEventListener("input", apply);
    apply();
  }
})();
