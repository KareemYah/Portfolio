// Nira needs first-party storage in some browsers. Keep this local view usable
// everywhere and open the full 3D survey in its own tab.
export function preparePanorama(dialog, url, signal) {
  const still = dialog.querySelector('#still');
  const photo = still.querySelector('img');
  const overview = dialog.querySelector('.overview');
  const frame = overview.querySelector('span');
  const [less, more] = dialog.querySelectorAll('.scaleTools button');
  const readout = dialog.querySelector('output');
  let zoom = 1;
  let drag;

  function updateOverview() {
    const { scrollWidth: w, scrollHeight: h } = still;
    if (!w || !h) return;
    Object.assign(frame.style, {
      left: still.scrollLeft / w * 100 + '%',
      top: still.scrollTop / h * 100 + '%',
      width: still.clientWidth / w * 100 + '%',
      height: still.clientHeight / h * 100 + '%',
    });
  }
  function navigate(event) {
    const bounds = overview.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    still.scrollLeft = x * still.scrollWidth - still.clientWidth / 2;
    still.scrollTop = y * still.scrollHeight - still.clientHeight / 2;
  }
  overview.onpointerdown = event => {
    event.preventDefault();
    overview.setPointerCapture(event.pointerId);
    navigate(event);
  };
  overview.onpointermove = event => {
    if (overview.hasPointerCapture(event.pointerId)) navigate(event);
  };

  // Keep the point under the cursor in place while zooming.
  function zoomTo(next, x = still.clientWidth / 2, y = still.clientHeight / 2, reset = false) {
    const u = reset ? .5 : (still.scrollLeft + x) / still.scrollWidth;
    const v = reset ? .5 : (still.scrollTop + y) / still.scrollHeight;
    zoom = Math.max(1, Math.min(4, next));
    const aspect = photo.naturalWidth / photo.naturalHeight || 1200 / 569;
    const width = Math.max(still.clientWidth, still.clientHeight * aspect) * zoom;
    photo.style.width = width + 'px';
    photo.style.height = width / aspect + 'px';
    still.scrollLeft = u * still.scrollWidth - x;
    still.scrollTop = v * still.scrollHeight - y;
    readout.textContent = Math.round(zoom * 100) + '%';
    less.disabled = zoom <= 1;
    more.disabled = zoom >= 4;
    updateOverview();
  }
  more.onclick = () => zoomTo(zoom + .5);
  less.onclick = () => zoomTo(zoom - .5);
  still.onkeydown = event => {
    if (event.ctrlKey || event.metaKey || !['-', '=', '+'].includes(event.key)) return;
    event.preventDefault();
    zoomTo(zoom + (event.key === '-' ? -.5 : .5));
  };
  still.onpointerdown = event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { x: still.scrollLeft + event.clientX, y: still.scrollTop + event.clientY };
    still.setPointerCapture(event.pointerId);
  };
  still.onpointermove = event => {
    if (!drag) return;
    still.scrollLeft = drag.x - event.clientX;
    still.scrollTop = drag.y - event.clientY;
  };
  still.onlostpointercapture = () => { drag = null; };
  still.ondblclick = event => zoomTo(zoom > 1 ? 1 : 2, event.offsetX, event.offsetY);
  still.addEventListener('scroll', updateOverview, { passive: true, signal });
  still.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || !event.deltaY) return;
    event.preventDefault();
    const rect = still.getBoundingClientRect();
    const step = Math.min(120, Math.abs(event.deltaY) * (event.deltaMode ? 32 : 1));
    zoomTo(zoom * Math.exp(-Math.sign(event.deltaY) * step * .0016),
      event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false, signal });
  window.addEventListener('resize', () => { if (dialog.open) zoomTo(zoom); }, { signal });

  return () => {
    if (!photo.hasAttribute('src')) {
      photo.src = url;
      overview.querySelector('img').src = url;
    }
    dialog.showModal();
    zoomTo(1, undefined, undefined, true);
  };
}
