export class EffectsManager {
    static createBloodEffect(container, x, y) {
        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.className = 'blood-particle';
            const size = Math.random() * 8 + 4;
            particle.style.width = size + 'px';
            particle.style.height = size + 'px';
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * 50 + 20;
            particle.style.setProperty('--tx', (Math.cos(angle) * dist) + 'px');
            particle.style.setProperty('--ty', (Math.sin(angle) * dist) + 'px');
            container.appendChild(particle);
            setTimeout(() => particle.remove(), 600);
        }
    }

    static createClickEffect(x, y) {
        const div = document.createElement('div');
        div.className = 'click-effect';
        div.style.left = (x - 30) + 'px';
        div.style.top = (y - 30) + 'px';
        document.body.appendChild(div);
        setTimeout(() => div.remove(), 400);
    }
}
