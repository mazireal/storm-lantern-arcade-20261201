// Keyboard and mouse input, read fresh every frame so controls answer in the same frame.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 480, y: 200, down: false, clicked: false };
  let anyKeyPressed = false;

  window.addEventListener('keydown', (event) => {
    keys.add(event.code);
    anyKeyPressed = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });

  function toArena(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }
  canvas.addEventListener('mousemove', toArena);
  canvas.addEventListener('mousedown', (event) => { toArena(event); mouse.down = true; mouse.clicked = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      const length = Math.hypot(x, y) || 1;
      return { x: x / length, y: y / length };
    },
    firing() {
      return mouse.down || keys.has('Space');
    },
    aim() {
      return { x: mouse.x, y: mouse.y };
    },
    pressed(code) {
      return keys.has(code);
    },
    consumeClick() {
      const was = mouse.clicked;
      mouse.clicked = false;
      return was;
    },
    consumeAnyKey() {
      const was = anyKeyPressed;
      anyKeyPressed = false;
      return was;
    },
  };
}
