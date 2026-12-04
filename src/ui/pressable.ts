import Phaser from 'phaser';

/**
 * Hace que un contenedor responda a toque/clic con un pequeño "hundido" al pulsar.
 * Devuelve el rectángulo táctil: actualízalo con setSize() cuando cambie el tamaño
 * (no se quita y se vuelve a poner, porque eso rompía los toques al girar la pantalla).
 */
export function makePressable(
  target: Phaser.GameObjects.Container,
  onPress: () => void,
  onHover?: (hovered: boolean) => void,
): Phaser.Geom.Rectangle {
  const hitZone = new Phaser.Geom.Rectangle(0, 0, 1, 1);
  let pressed = false;
  target.setInteractive({
    hitArea: hitZone,
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
    useHandCursor: true,
  });
  target.on('pointerover', () => onHover?.(true));
  target.on('pointerout', () => {
    pressed = false;
    target.setScale(1);
    onHover?.(false);
  });
  target.on('pointerdown', () => {
    pressed = true;
    target.setScale(0.96);
  });
  target.on('pointerup', () => {
    target.setScale(1);
    if (pressed) {
      pressed = false;
      onPress();
    }
  });
  return hitZone;
}
