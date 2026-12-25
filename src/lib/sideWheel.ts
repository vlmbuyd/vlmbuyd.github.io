/**
 * 옆으로 굴린 휠과 트랙패드 손짓을 한 번에 한 장씩만 넘기게 셉니다. (PageTurner)
 * 트랙패드는 손을 뗀 뒤에도 관성으로 신호가 이어지므로, 한 장을 넘긴 손짓이 잦아들 때까지는 더 넘기지 않습니다.
 * 잦아들던 신호가 다시 뚜렷이 커지면 새로 민 것으로 봅니다. 위아래로 굴린 것은 긴 글을 읽는 스크롤로 두고 세지 않습니다.
 */
const NEED = 36; // 이만큼 밀면 넘깁니다(px)
const QUIET = 140; // 이만큼 조용하면 손짓이 끝난 것으로 봅니다(ms)
const REST = 420; // 한 장을 넘긴 뒤 새 손짓을 받기까지 쉬는 시간(ms)

export function sideWheel() {
  let sum = 0;
  let last = -Infinity;
  let turned = -Infinity;
  let held = false;
  let low = 0; // 넘긴 뒤 지금까지 가장 약했던 신호
  return (dx: number, dy: number, now: number): -1 | 0 | 1 => {
    if (Math.abs(dx) <= Math.abs(dy)) return 0;
    const size = Math.abs(dx);
    if (now - last > QUIET) {
      sum = 0;
      held = false;
    } else if (held) {
      low = Math.min(low, size);
      if (now - turned > REST && size > low * 2 + 8) {
        sum = 0;
        held = false;
      }
    }
    last = now;
    if (held) return 0;
    if (sum * dx < 0) sum = 0;
    sum += dx;
    if (Math.abs(sum) < NEED) return 0;
    held = true;
    turned = now;
    low = size;
    return sum > 0 ? 1 : -1;
  };
}
