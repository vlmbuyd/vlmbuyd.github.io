/** 페이지가 바뀔 때마다 새로 그려지는 껍데기. 짧게 떠오르며 나타납니다. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
