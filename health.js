"use strict";

export const playerHealth = {
    current: 3,
    max: 3,
    isInvulnerable: false,
    invulnerabilityMs: 1000 // 1-second cooldown between hits
};

export function updateHealthUI() {
    for (let i = 1; i <= playerHealth.max; i++) {
        const segment = document.getElementById(`hp-${i}`);
        if (!segment) continue;

        if (i <= playerHealth.current) {
            segment.classList.add("active");
        } else {
            segment.classList.remove("active");
        }
    }
}

export function takeDamage(onGameOver) {
    if (playerHealth.isInvulnerable || playerHealth.current <= 0) return;

    playerHealth.current--;
    updateHealthUI();

    if (playerHealth.current <= 0) {
        if (typeof onGameOver === "function") {
            onGameOver();
        } else {
            alert("Game Over!");
            resetHealth();
        }
        return;
    }

    playerHealth.isInvulnerable = true;
    setTimeout(() => {
        playerHealth.isInvulnerable = false;
    }, playerHealth.invulnerabilityMs);
}

export function resetHealth() {
    playerHealth.current = playerHealth.max;
    playerHealth.isInvulnerable = false;
    updateHealthUI();
}
