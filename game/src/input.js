// Keyboard, mouse and touch, reduced to four intents the game loop reads:
// jump (pressed this frame), jumpHeld, slide (held) and confirm (start /
// restart). Nothing here knows about the game state.

export function createInput(target) {
  const state = {
    jumpPressed: false,
    jumpHeld: false,
    slideHeld: false,
    confirmPressed: false,
    pausePressed: false,
    mutePressed: false,
  };
  let jumpQueued = false;
  let confirmQueued = false;
  let pauseQueued = false;
  let muteQueued = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      event.preventDefault();
      jumpQueued = true;
      state.jumpHeld = true;
    }
    if (code === 'ArrowDown' || code === 'KeyS' || code === 'ShiftLeft') {
      event.preventDefault();
      state.slideHeld = true;
    }
    if (code === 'Enter') {
      confirmQueued = true;
    }
    if (code === 'KeyP') pauseQueued = true;
    if (code === 'KeyM') muteQueued = true;
  }

  function onKeyUp(event) {
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      state.jumpHeld = false;
    }
    if (code === 'ArrowDown' || code === 'KeyS' || code === 'ShiftLeft') {
      state.slideHeld = false;
    }
  }

  function onPointerDown(event) {
    event.preventDefault();
    // Tap the top half to jump, the bottom half to slide; a tap anywhere
    // also confirms on the title and end screens.
    const rect = target.getBoundingClientRect();
    const y = event.clientY - rect.top;
    if (y < rect.height * 0.5) jumpQueued = true;
    else state.slideHeld = true;
    confirmQueued = true;
  }

  function onPointerUp() {
    state.slideHeld = false;
  }

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('pointerdown', onPointerDown);
  target.addEventListener('pointerup', onPointerUp);
  target.addEventListener('pointerleave', onPointerUp);
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  return {
    state,
    // Called once per frame by the loop: moves one-frame presses into the
    // state the game reads, then clears them.
    poll() {
      state.jumpPressed = jumpQueued;
      state.confirmPressed = confirmQueued;
      state.pausePressed = pauseQueued;
      state.mutePressed = muteQueued;
      jumpQueued = false;
      confirmQueued = false;
      pauseQueued = false;
      muteQueued = false;
    },
  };
}
