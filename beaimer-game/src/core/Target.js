export class Target {
    constructor(x, y, size, lifespan) {
        this.x = x;
        this.y = y;
        this.maxRadius = size / 2;
        this.lifespan = lifespan;
        this.startTime = performance.now();
        this.radius = 0;
        this.dead = false;
        this.hit = false;
    }

    update(now) {
        const elapsed = now - this.startTime;
        const progress = elapsed / this.lifespan;

        if (progress >= 1) {
            this.dead = true;
            return;
        }

        // Bounce effect: Grows until 0.5, then immediately shrinks
        if (progress < 0.5) {
            const p = progress / 0.5;
            this.radius = Math.max(0, this.maxRadius * Math.sin(p * Math.PI / 2));
        } else {
            const p = (progress - 0.5) / 0.5;
            this.radius = Math.max(0, this.maxRadius * Math.cos(p * Math.PI / 2));
        }
    }

    draw(ctx) {
        if (this.dead) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 87, 34, 0.2)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
        grad.addColorStop(0, '#fff');
        grad.addColorStop(0.7, '#ff5722');
        grad.addColorStop(1, '#e64a19');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
    }

    isInside(tx, ty) {
        const dist = Math.sqrt((tx - this.x) ** 2 + (ty - this.y) ** 2);
        return dist <= this.radius;
    }
}
