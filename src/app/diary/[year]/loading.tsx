import PlanetLoader from '@/components/PlanetLoader';

/** 다른 해의 일기장을 펼치는 동안. 빈 화면 대신 행성이가 구름을 남기며 날아갑니다. */
export default function Loading() {
  return <PlanetLoader label="일기장을 펼치는 중" />;
}
