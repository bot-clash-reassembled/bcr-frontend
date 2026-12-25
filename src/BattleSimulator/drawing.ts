export class Laser {
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
    length: number = 100;
    width: number = 4;
    angle: number;

    constructor(x: number, y: number, vx: number, vy: number, color: string) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.angle = Math.atan2(vy, vx);
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.strokeStyle = this.color;
        ctx.lineWidth = this.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + Math.cos(this.angle) * this.length, this.y + Math.sin(this.angle) * this.length);
        ctx.stroke();

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + Math.cos(this.angle) * this.length, this.y + Math.sin(this.angle) * this.length);
        ctx.stroke();

        // const hb = this.getHitbox();
        // ctx.strokeStyle = '#fff';
        // ctx.lineWidth = 1;
        // ctx.strokeRect(hb.left, hb.top, hb.right - hb.left, hb.bottom - hb.top);
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
    }

    isOffScreen(width: number, height: number) {
        return this.x < 0 || this.x > width || this.y < 0 || this.y > height;
    }

    getHitbox() {
        const x2 = this.x + Math.cos(this.angle) * this.length;
        const y2 = this.y + Math.sin(this.angle) * this.length;
        return {
            left: Math.min(this.x, x2),
            right: Math.max(this.x, x2),
            top: Math.min(this.y, y2) - this.width / 2,
            bottom: Math.max(this.y, y2) + this.width / 2
        };
    }
}

export class Spaceship {
    x: number;
    y: number;
    color: string;
    direction: number;
    width: number = 60;
    height: number = 30;
    velocity: number = 1;
    targetY: number;
    lasers: Laser[] = [];
    isMoving: boolean = true;
    name: string = '';
    id: number;
    vitalityRatio: number = 100;
    targetVitalityRatio: number = 100;
    shieldRatio: number = 0;
    showHealthBar: boolean = false;

    constructor(x: number, y: number, color: string, direction: number) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.direction = direction;
        this.targetY = y;
    }

    setVitality(ratio: number) {
        this.targetVitalityRatio = Math.max(0, Math.min(100, ratio));
    }

    setShieldRatio(ratio: number) {
        if (Number.isFinite(ratio)) {
            this.shieldRatio = Math.max(0, Math.min(1, ratio));
        }
    }

    getHealthColor(ratio: number): string {
        const clamped = Math.max(0, Math.min(100, ratio));
        let r: number, g: number, b: number;
        if (clamped >= 65) {
            const factor = (clamped - 65) / 35; // 0 at 65%, 1 at 100%
            r = Math.round(255 + (46 - 255) * factor);
            g = Math.round(140 + (213 - 140) * factor);
            b = Math.round(0 + (115 - 0) * factor);
        } else if (clamped >= 35) {
            const factor = (clamped - 35) / 30; // 0 at 35%, 1 at 65%
            r = Math.round(255 + (255 - 255) * factor);
            g = Math.round(71 + (140 - 71) * factor);
            b = Math.round(87 + (0 - 87) * factor);
        } else {
            const factor = clamped / 35; // 0 at 0%, 1 at 35%
            r = Math.round(200 + (255 - 200) * factor);
            g = Math.round(30 + (71 - 30) * factor);
            b = Math.round(45 + (87 - 45) * factor);
        }
        return `rgb(${r}, ${g}, ${b})`;
    }

    drawHealthBar(ctx: CanvasRenderingContext2D) {
        const barWidth = 12;
        const barHeight = 100;
        const barX = -50;
        const barY = -barHeight / 2;

        const clampedRatio = Math.max(0, Math.min(100, this.vitalityRatio));
        const fillHeight = (clampedRatio / 100) * barHeight;
        const healthColor = this.getHealthColor(clampedRatio);

        // Bar background
        ctx.fillStyle = 'rgba(11, 11, 29, 0.7)';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        // Solid color fill from bottom to top
        if (fillHeight > 0) {
            ctx.fillStyle = healthColor;
            ctx.fillRect(barX, barY + (barHeight - fillHeight), barWidth, fillHeight);
        }

        // White border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(barX, barY, barWidth, barHeight);
    }

    drawShield(ctx: CanvasRenderingContext2D) {
        const ratio = Math.max(0, Math.min(1, this.shieldRatio ** 3));
        if (ratio === 0) return;

        ctx.save();
        ctx.globalAlpha = ratio;
        ctx.strokeStyle = '#57d8ff';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(87, 216, 255, 0.9)';
        ctx.shadowBlur = 14 * ratio;
        ctx.beginPath();
        ctx.arc(0, 0, 45, -Math.PI / 3, Math.PI / 3);
        ctx.stroke();
        ctx.restore();
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        ctx.translate(this.x, this.y);
        if (this.direction === -1) {
            ctx.scale(-1, 1);
        }

        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(30, 0);
        ctx.quadraticCurveTo(10, -15, -20, -15);
        ctx.lineTo(-25, -15);
        ctx.lineTo(-25, 15);
        ctx.lineTo(-20, 15);
        ctx.quadraticCurveTo(10, 15, 30, 0);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(-10, -15);
        ctx.lineTo(-25, -25);
        ctx.lineTo(-25, -15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-10, 15);
        ctx.lineTo(-25, 25);
        ctx.lineTo(-25, 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(173, 216, 230, 0.8)';
        ctx.beginPath();
        ctx.arc(5, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f1c40f';
        ctx.fillRect(-30, -8, 5, 16);

        this.drawShield(ctx);

        if (this.showHealthBar) {
            this.drawHealthBar(ctx);
        }

        ctx.restore();
    }

    update(canvasHeight: number) {
        if (this.isMoving) {
            const maxY = canvasHeight / 3;
            if (Math.abs(this.y - this.targetY) < 5 || this.targetY > maxY || this.targetY < 50) {
                this.targetY = 50 + Math.random() * (maxY - 100);
            }
            if (this.y < this.targetY) this.y += this.velocity;
            else this.y -= this.velocity;
        }

        if (this.vitalityRatio !== this.targetVitalityRatio) {
            const diff = this.targetVitalityRatio - this.vitalityRatio;
            if (Math.abs(diff) < 0.1) {
                this.vitalityRatio = this.targetVitalityRatio;
            } else {
                this.vitalityRatio += diff * 0.08;
            }
        }

        for (let i = this.lasers.length - 1; i >= 0; i--) {
            this.lasers[i].update();
        }
    }

    shoot(target: Spaceship, isHit: boolean) {
        const startX = this.x + (this.direction * 30);
        const laserSpeed = 70;
        let vx, vy;

        if (isHit && target) {
            const dx = target.x - startX;
            const dy0 = target.y - this.y;
            const tvy = (target.y < target.targetY) ? target.velocity : -target.velocity;
            const a = laserSpeed * laserSpeed - tvy * tvy;
            const b = -2 * dy0 * tvy;
            const c = -(dx * dx + dy0 * dy0);
            const discriminant = b * b - 4 * a * c;

            if (discriminant >= 0) {
                const t = (-b + Math.sqrt(discriminant)) / (2 * a);
                vx = dx / t;
                vy = (dy0 + tvy * t) / t;
            } else {
                const angle = Math.atan2(target.y - this.y, target.x - startX);
                vx = Math.cos(angle) * laserSpeed;
                vy = Math.sin(angle) * laserSpeed;
            }
        } else if (target) {
            const angle = Math.atan2(target.y - this.y, target.x - startX);
            const diversion = (Math.random() - 0.5) * 0.4 + (Math.random() > 0.5 ? 0.3 : -0.3);
            vx = Math.cos(angle + diversion) * laserSpeed;
            vy = Math.sin(angle + diversion) * laserSpeed;
        } else {
            vx = this.direction * laserSpeed;
            vy = 0;
        }
        this.lasers.push(new Laser(startX, this.y, vx, vy, this.color));
    }
}
