function initPointerGlow() {
  const supportsFinePointer =
    window.matchMedia &&
    window.matchMedia("(pointer: fine)").matches &&
    !(window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  if (!supportsFinePointer) {
    return;
  }

  const glow = document.createElement("div");
  const dot = document.createElement("div");
  glow.className = "cursor-glow";
  dot.className = "cursor-dot";
  document.body.append(glow, dot);

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let currentX = targetX;
  let currentY = targetY;
  let frameId = 0;

  function render() {
    currentX += (targetX - currentX) * 0.18;
    currentY += (targetY - currentY) * 0.18;

    const transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
    glow.style.transform = transform;
    dot.style.transform = transform;

    if (
      Math.abs(targetX - currentX) > 0.2 ||
      Math.abs(targetY - currentY) > 0.2
    ) {
      frameId = window.requestAnimationFrame(render);
    } else {
      frameId = 0;
    }
  }

  function updatePointer(clientX, clientY) {
    targetX = clientX;
    targetY = clientY;

    if (!frameId) {
      frameId = window.requestAnimationFrame(render);
    }
  }

  function updateHoverState(target) {
    const interactive =
      target instanceof Element
        ? target.closest(
            "a, button, input, textarea, label, .product-card, .story-card, .feature-card, .cart-item"
          )
        : null;
    document.body.classList.toggle("cursor-hovering", Boolean(interactive));
  }

  document.addEventListener("pointermove", (event) => {
    document.body.classList.add("cursor-active");
    updatePointer(event.clientX, event.clientY);
    updateHoverState(event.target);
  });

  document.addEventListener("pointerdown", () => {
    document.body.classList.add("cursor-pressed");
  });

  document.addEventListener("pointerup", () => {
    document.body.classList.remove("cursor-pressed");
  });

  document.addEventListener("pointerleave", () => {
    document.body.classList.remove("cursor-active", "cursor-hovering", "cursor-pressed");
  });

  window.addEventListener("blur", () => {
    document.body.classList.remove("cursor-active", "cursor-hovering", "cursor-pressed");
  });
}

document.addEventListener("DOMContentLoaded", initPointerGlow);
