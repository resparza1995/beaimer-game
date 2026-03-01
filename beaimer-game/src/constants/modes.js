export const MODES = {
    challenge: {
        name: 'Challenge',
        targetSize: 52,
        timePerTarget: 3500,    // Increased from 2500
        spawnInterval: 800,    // Decreased from 1200
        decreaseInterval: 3000,
        multiplierStep: 0.1,
        livesOnExpire: true,
        livesOnMiss: true
    },
    training: {
        name: 'Training',
        targetSize: 55,
        timePerTarget: 4500,    // Increased from 3500
        spawnInterval: 1000,   // Decreased from 1500
        livesOnExpire: false,
        livesOnMiss: true
    }
};
