// Asks for a phone to be turned sideways. A game this wide gets a very small picture on an upright phone.
// A run in progress waits and goes on after turning.

// The rule: an upright window as narrow as a phone, on a device whose main pointer is a finger. A narrow window on a
// computer has a mouse, and an upright booth screen is wider. Whoever cannot turn the screen plays on with the button.
const UPRIGHT_PHONE = '(orientation: portrait) and (max-width: 500px) and (pointer: coarse)';
// milliseconds to get the hands back in place before a waiting run goes on
const BREATH = 900;

export function createTurnNotice(game) {
  const notice = document.getElementById('turn');
  const question = document.getElementById('turn-text');
  const waiting = document.getElementById('turn-waiting');
  const skip = document.getElementById('turn-skip');
  const upright = matchMedia(UPRIGHT_PHONE);
  // paused here, not by the player
  let ours = false;
  let wasHeld = false;
  let timer = 0;

  function goOn() {
    clearTimeout(timer);
    const letGo = wasHeld && game.paused;
    ours = wasHeld = false;
    // a run does not go on while the page is hidden: then it takes a press, as after any other pause
    if (document.hidden && game.mode === 'play') return;
    game.pause(false);
    if (letGo) {
      // the finger has left the screen meanwhile, and a paused game does not hear that
      const { x, y } = game.host.pointer;
      game.input('up', x, y, game.now, true);
    }
  }

  function show() {
    clearTimeout(timer);
    ours ||= !game.paused;
    wasHeld ||= game.host.pointer.down;
    waiting.hidden = game.mode !== 'play';
    notice.hidden = false;
    game.pause(true);
  }

  function turned() {
    if (upright.matches) return show();
    if (notice.hidden) return;
    notice.hidden = true;
    if (ours) {
      timer = setTimeout(goOn, game.mode === 'play' ? BREATH : 0);
    }
  }

  skip.onclick = () => {
    notice.hidden = true;
    goOn();
  };
  upright.addEventListener('change', turned);
  turned();

  return {
    get open() {
      return !notice.hidden;
    },

    translate() {
      question.textContent = game.korean ? '휴대폰을 옆으로 돌려 주세요' : 'Turn your phone sideways';
      waiting.textContent = game.korean ? '하던 판은 기다리고 있어요' : 'Your run is waiting';
      skip.textContent = game.korean ? '이대로 하기' : 'Play like this';
    },
  };
}
