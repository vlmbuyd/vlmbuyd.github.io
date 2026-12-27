/**
 * FAll:ing 프로젝트 첫머리의 그림. 축제 포스터에서 하늘을 떨어지던 하냥이와 알껍질을 쓴 병아리를 연필 낙서로 다시 그렸습니다.
 * 학식하냥의 하냥이(doodles.json 의 hanyangi)와 같은 선과 색을 쓰고, 자세와 비율은 포스터 원화(931 x 853)를 따릅니다.
 * 부위마다 겹을 나눠 연필 결은 한 번만 칠하고 자리만 옮깁니다. 움직임은 FallingArt.module.css, 손짓에 답하는 일은 FallingPlay.tsx 에 있습니다.
 */
import type { ReactNode } from 'react';
import clsx from 'clsx';
import FallingPlay from './FallingPlay';
import s from './FallingArt.module.css';

type Fill = 'paper' | 'mane' | 'ochre' | 'rose' | 'clay' | 'ink';
/** 선 굵기(원화 좌표). 화면에서 학식하냥의 선과 비슷한 굵기로 보입니다. */
const LINE = 11;

/** 획 하나. 칠한 면은 다른 낙서처럼 선에서 살짝 어긋나게 찍습니다. line 이 false 면 칠만, w 는 굵기 배율입니다. */
function P({ d, w = 1, fill, line = true, tone }: { d: string; w?: number; fill?: Fill; line?: boolean; tone?: Fill }) {
  return (
    <>
      {fill && <path className={clsx(s.fill, s[fill])} d={d} transform="translate(5 3.5)" />}
      {line && <path className={tone && s[`${tone}Line`]} d={d} strokeWidth={LINE * w} />}
    </>
  );
}

/** 원화를 320 x 300 칸에 옮겨 놓는 변환 */
const PLACE = 'translate(-30 -23) scale(0.4)';

/** 따로 움직이는 겹 하나. 연필 결은 살짝 비치므로, 뒤 겹의 선을 가려야 하는 모양(back)은 바탕색으로 먼저 메웁니다. */
function Layer({ name, back, children }: { name?: string; back?: string; children: ReactNode }) {
  return (
    <svg className={clsx(s.layer, name && s[name])} viewBox="0 0 320 300" aria-hidden="true">
      {back && <path className={clsx(s.fill, s.back)} d={back} transform={`${PLACE} translate(2.5 2)`} />}
      <g filter="url(#pencil)">
        <g transform={PLACE}>{children}</g>
      </g>
    </svg>
  );
}

const MANE =
  'M242 214 C190 202 138 222 114 272 C88 326 92 394 132 430 C142 462 166 478 197 484 C193 500 196 510 206 518 C240 534 262 554 284 588 C264 584 246 584 230 590 C258 632 330 646 396 634 C500 640 640 586 676 526 C704 486 704 424 678 380 C698 326 688 264 652 238 C624 218 584 214 552 230 C520 160 450 116 378 116 C300 118 246 158 242 214 Z';
const FACE =
  'M264 430 C226 412 206 376 208 342 C212 290 252 258 300 259 C318 260 330 264 342 269 C380 246 500 228 562 274 C612 330 642 400 642 470 C642 500 636 520 620 552 C560 606 470 634 400 620 C330 604 276 548 268 500 C260 472 260 452 264 430 Z';
/** 이마로 쏟아져 끝이 말리는 앞머리 */
const LOCK = 'M380 240 C386 296 436 346 506 350 C526 353 546 353 564 349 C530 328 510 290 526 254 C490 224 420 214 380 240 Z';

/** 바람 줄기의 자리(%), 길이, 지나가는 데 걸리는 시간(초) */
const GUSTS = [[1, 52, 1.15], [15, 34, 0.9], [31, 24, 1.3], [57, 40, 1], [73, 26, 1.2], [88, 46, 0.95], [97, 36, 1.1]] as const;
/** 낙엽의 자리(%), 크기(%), 색, 지나가는 데 걸리는 시간(초) */
const LEAVES = [[3, 7.2, 'clay', 2.3], [90, 6, 'ochre', 2.7], [22, 5.4, 'rose', 3], [68, 6.6, 'ochre', 2.5], [46, 5.2, 'clay', 2.9]] as const;

export default function FallingArt() {
  return (
    <FallingPlay className={s.scene}>
      {/* 떨어지는 동안 위로 스쳐 가는 바람 줄기와 가을 낙엽. 겹을 통째로 밀어 올려 연필 결을 다시 칠하지 않습니다. */}
      <span className={s.passing} aria-hidden="true">
        {GUSTS.map(([x, h, beat], i) => (
          <span key={i} className={s.gust} style={{ animationDuration: `${beat}s`, animationDelay: `${-0.41 * i}s` }}>
            <svg viewBox={`-5 -4 10 ${h + 8}`} style={{ left: `${x}%`, width: '3.1%' }}>
              <path d={`M0 0Q${i % 2 ? 1 : -1} ${h / 2} 0 ${h}`} strokeWidth={i % 2 ? 2.6 : 3.4} filter="url(#pencil-fine)" />
            </svg>
          </span>
        ))}
        {LEAVES.map(([x, w, tone, beat], i) => (
          <span key={i} className={s.leafLane} style={{ animationDuration: `${beat}s`, animationDelay: `${-0.83 * i}s` }}>
            <svg viewBox="-22 -24 44 50" className={s.leaf} style={{ left: `${x}%`, width: `${w}%` }}>
              <g filter="url(#pencil-fine)">
                <path className={clsx(s.fill, s[tone])} d="M0 -17 C12 -10 14 4 0 14 C-14 4 -12 -10 0 -17 Z" transform="translate(1.4 1)" />
                <path d="M0 -17 C12 -10 14 4 0 14 C-14 4 -12 -10 0 -17 Z M0 -8 L0 21" strokeWidth="2.6" />
              </g>
            </svg>
          </span>
        ))}
      </span>

      <span className={s.float}>
        <span className={s.roll} data-roll="">
          <Layer name="tail" back="M676 652 C722 646 760 668 784 692 L772 706 C744 680 716 666 678 668 Z M766 692 C790 674 816 684 832 710 C848 738 844 752 826 757 C800 760 768 744 764 714 C763 704 764 698 766 692 Z">
            <P d="M676 652 C722 646 760 668 784 692 L772 706 C744 680 716 666 678 668 Z" fill="paper" w={0.9} />
            <P d="M766 692 C790 674 816 684 832 710 C848 738 844 752 826 757 C800 760 768 744 764 714 C763 704 764 698 766 692 Z" fill="mane" />
          </Layer>
          <Layer name="farArm" back="M668 500 C700 478 716 440 714 404 C712 384 730 376 741 387 C748 370 771 374 769 396 C770 450 742 512 690 548 Z">
            <P d="M668 500 C700 478 716 440 714 404 C712 384 730 376 741 387 C748 370 771 374 769 396 C770 450 742 512 690 548 Z" fill="paper" w={0.9} />
          </Layer>

          <span className={s.head}>
            <Layer name="mane" back={MANE}>
              <P d={MANE} fill="mane" />
            </Layer>
            <Layer back={`M560 268 C606 238 650 268 652 312 C653 336 644 354 632 370 C600 352 572 316 560 268 Z ${FACE}`}>
              <P d="M560 268 C606 238 650 268 652 312 C653 336 644 354 632 370 C600 352 572 316 560 268 Z" fill="paper" w={0.9} />
              <path className={clsx(s.fill, s.ochre)} d="M592 274 C616 270 632 290 631 312 C630 322 628 330 625 336 C617 312 606 292 592 274 Z" />
              <P d={FACE} fill="paper" />
              <path className={clsx(s.fill, s.ochre)} d="M318 293 C278 280 246 304 243 344 C243 368 256 384 270 391 C272 352 288 318 318 293 Z" />
              <path className={s.cheek} d="M394 441 L430 432 M604 430 L624 438" strokeWidth={17} />
              <P d="M522 402 L546 401 M534 402 L540 438" w={0.8} />
              <P d="M510 426 C511 440 526 447 540 439 C552 446 567 441 567 427" w={0.85} />
            </Layer>
            <Layer name="lock" back={LOCK}>
              <path className={clsx(s.fill, s.mane)} d={LOCK} />
              <P d="M370 214 C382 292 436 346 506 350 C526 353 546 353 564 349 C530 328 510 290 526 254" />
              <P d="M268 168 C296 140 346 128 394 134 M446 214 C452 244 464 268 482 286" w={0.55} tone="ink" />
            </Layer>
            <Layer name="eyes">
              <path d="M444 396 L449 416 M583 395 L588 415" strokeWidth={19} />
              <P d="M418 358 C424 344 440 342 453 353 M566 361 C572 352 582 353 588 364" w={0.75} />
              <P d="M529 449 C531 474 540 494 551 495 C561 490 564 468 560 449 C550 444 540 444 529 449 Z" fill="clay" w={0.75} />
            </Layer>
            <Layer name="glee">
              <P d="M424 384 L458 404 L427 424 M606 384 L575 404 L606 424" w={1.15} />
              <P d="M521 448 C520 480 534 512 551 513 C568 508 575 474 567 447 C552 442 536 443 521 448 Z" fill="clay" w={0.85} />
            </Layer>
          </span>

          <Layer back="M476 662 C468 640 480 610 500 590 C530 552 570 536 610 539 L694 552 C718 590 716 640 692 676 C652 712 560 714 502 686 C488 680 480 672 476 662 Z">
            <P d="M476 662 C468 640 480 610 500 590 C530 552 570 536 610 539 L694 552 C718 590 716 640 692 676 C652 712 560 714 502 686 C488 680 480 672 476 662 Z" fill="paper" />
            <P d="M536 574 L548 592 M556 562 L567 580 M576 554 L585 570" w={0.7} tone="mane" />
          </Layer>
          <Layer name="nearArm" back="M462 624 C404 612 352 572 318 514 C324 497 313 487 304 494 C299 498 299 505 294 499 C282 488 267 494 264 510 C262 560 330 622 456 652 Z">
            <P d="M462 624 C404 612 352 572 318 514 C324 497 313 487 304 494 C299 498 299 505 294 499 C282 488 267 494 264 510 C262 560 330 622 456 652 Z" fill="paper" />
          </Layer>
          <Layer back="M404 610 C440 602 470 597 500 590 C522 610 526 640 512 661 C490 673 462 677 440 675 C424 668 408 654 398 640 C410 634 410 620 404 610 Z">
            <P d="M404 610 C440 602 470 597 500 590 C522 610 526 640 512 661 C490 673 462 677 440 675 C424 668 408 654 398 640 C410 634 410 620 404 610 Z" fill="mane" />
          </Layer>
          <Layer name="farLeg" back="M702 566 C728 554 750 552 768 538 C786 524 812 536 812 560 C808 592 770 616 718 628 Z">
            <P d="M702 566 C728 554 750 552 768 538 C786 524 812 536 812 560 C808 592 770 616 718 628 Z" fill="paper" w={0.9} />
            <P d="M790 548 L796 560" w={0.6} />
          </Layer>
          <Layer back="M594 552 C591 580 588 604 582 624 C563 638 559 650 567 662 C588 693 622 703 662 690 C692 678 710 656 720 634 L710 570 L664 564 Z">
            <P d="M594 552 C591 580 588 604 582 624 C563 638 559 650 567 662 C588 693 622 703 662 690 C692 678 710 656 720 634 L710 570 L664 564 Z" fill="paper" />
            <P d="M666 568 C668 596 670 624 674 650" w={0.65} />
          </Layer>
          <Layer name="nearLeg" back="M618 560 C628 536 640 520 647 498 C654 478 688 480 693 502 C698 526 688 548 680 572 C660 580 636 574 618 560 Z">
            <P d="M618 560 C628 536 640 520 647 498 C654 478 688 480 693 502 C698 526 688 548 680 572 C660 580 636 574 618 560 Z" fill="paper" w={0.9} />
            <P d="M664 498 L666 511" w={0.6} />
          </Layer>
        </span>
      </span>

      {/* 알껍질을 쓴 병아리. 누르면 머리가 껍질에서 깜짝 튀어 오릅니다. */}
      <span className={s.chick}>
        <span className={s.layer} data-hop="">
          <Layer back="M702 200 C674 152 684 92 736 92 C778 94 792 140 796 180 C796 226 724 244 702 200 Z">
            <P d="M702 200 C674 152 684 92 736 92 C778 94 792 140 796 180 C796 226 724 244 702 200 Z" fill="paper" w={0.9} />
            <path d="M707 154 L709 162 M746 139 L749 147" strokeWidth={12} />
            <P d="M720 160 L731 152 L742 156 L732 164 Z" fill="ochre" w={0.55} />
            <path className={s.cheek} d="M708 172 L714 171 M756 154 L761 153" strokeWidth={9} />
          </Layer>
        </span>
        <Layer back="M700 198 C714 188 722 204 732 183 C742 178 748 192 760 173 C772 176 784 178 797 160 C802 145 816 148 817 161 C837 169 843 200 833 213 C821 227 808 222 798 232 C764 247 724 240 700 198 Z">
          <P d="M784 238 L782 254 M800 232 L798 248" w={0.8} />
          <P d="M700 198 C714 188 722 204 732 183 C742 178 748 192 760 173 C772 176 784 178 797 160 C802 145 816 148 817 161 C837 169 843 200 833 213 C821 227 808 222 798 232 C764 247 724 240 700 198 Z" fill="rose" w={0.9} />
          <P d="M758 206 L759 222 M772 203 L773 218 M758 214 L773 211" w={0.6} />
        </Layer>
        <Layer name="wing" back="M704 202 C692 189 684 196 688 208 C694 215 703 213 710 209">
          <P d="M704 202 C692 189 684 196 688 208 C694 215 703 213 710 209" fill="paper" w={0.8} />
        </Layer>
      </span>
    </FallingPlay>
  );
}
