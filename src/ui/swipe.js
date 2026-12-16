// Capture on the original button so a tap still produces a native click.
// Only the playing surface opts out of scrolling. One stroke moves one cell.
function bindGameSwipe(surface, targetFor, onSwipe, immediate = false) {
    let stroke = null;
    let suppress = false;
    surface.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0 || stroke) return;
        suppress = false;
        const target = targetFor(e.target);
        if (!target || target.disabled) return;
        target.setPointerCapture?.(e.pointerId);
        stroke = { target, id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    function move(e) {
        if (!stroke || e.pointerId !== stroke.id) return;
        const dx = e.clientX - stroke.x, dy = e.clientY - stroke.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return;
        suppress = true;
        const horizontal = Math.abs(dx) > Math.abs(dy);
        stroke.step = horizontal ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
        if (immediate) finish(e);
        else stroke.target.classList.add('sg-dragging');
    }
    function finish(e) {
        if (!stroke || e.pointerId !== stroke.id) return;
        const { target, step } = stroke;
        stroke = null;
        target.classList.remove('sg-dragging');
        if (step && target.isConnected && !target.disabled) onSwipe(target, ...step);
    }
    function cancel(e) {
        if (!stroke || e.pointerId !== stroke.id) return;
        stroke.target.classList.remove('sg-dragging');
        stroke = null;
        suppress = true;
    }
    surface.addEventListener('pointermove', move);
    surface.addEventListener('pointerup', (e) => {
        move(e);
        finish(e);
    });
    surface.addEventListener('pointercancel', cancel);
    surface.addEventListener('lostpointercapture', cancel);
    surface.addEventListener('click', (e) => {
        if (!suppress || !e.detail) return;
        e.preventDefault();
        e.stopPropagation();
    }, true);
}
