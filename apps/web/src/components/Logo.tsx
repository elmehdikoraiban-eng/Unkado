import { useId } from "react";
import { BRAND } from "@mamanona/shared";

/**
 * Logo : le mot « uneliste » en bleu, seul, d'une seule couleur. Le « u » est dessiné comme une bouche qui sourit,
 * les autres lettres viennent de Plus Jakarta Sans ExtraBold (tracés, donc aucune police à charger).
 * De temps en temps (à l'affichage de la page, puis toutes les 9 secondes environ), les quatre couleurs de la barre
 * de chargement traversent les lettres, puis le logo redevient bleu (voir .logo-wave dans globals.css).
 */
const U = "M31 -547C31 -150 228 16 418 16S805 -150 805 -547H670C670 -312 548 -228 418 -228S166 -312 166 -547Z";
const REST = "M852 0V-546H992V-438L984 -462Q1003 -511 1045.5 -534.5Q1088 -558 1145 -558Q1207 -558 1253.5 -532Q1300 -506 1326 -459.5Q1352 -413 1352 -351V0H1202V-319Q1202 -351 1189.5 -374Q1177 -397 1154.5 -410Q1132 -423 1102 -423Q1073 -423 1050 -410Q1027 -397 1014.5 -374Q1002 -351 1002 -319V0ZM1674 12Q1587 12 1523 -26.5Q1459 -65 1424 -130Q1389 -195 1389 -274Q1389 -356 1425.5 -420Q1462 -484 1524 -521Q1586 -558 1664 -558Q1729 -558 1779 -537.5Q1829 -517 1863.5 -480Q1898 -443 1916 -394.5Q1934 -346 1934 -289Q1934 -273 1932.5 -257.5Q1931 -242 1927 -231H1518V-341H1842L1771 -289Q1781 -332 1770 -365.5Q1759 -399 1731.5 -418.5Q1704 -438 1664 -438Q1625 -438 1597 -419Q1569 -400 1555 -363Q1541 -326 1544 -273Q1540 -227 1555 -192Q1570 -157 1601 -137.5Q1632 -118 1676 -118Q1716 -118 1744.5 -134Q1773 -150 1789 -178L1909 -121Q1893 -81 1858.5 -51Q1824 -21 1777 -4.5Q1730 12 1674 12ZM1982 0V-757H2132V0ZM2202 0V-546H2352V0ZM2202 -595V-745H2352V-595ZM2636 12Q2546 12 2479.5 -30.5Q2413 -73 2389 -145L2499 -197Q2520 -153 2556 -128Q2592 -103 2636 -103Q2668 -103 2685 -116Q2702 -129 2702 -152Q2702 -164 2696 -172.5Q2690 -181 2678 -188Q2666 -195 2648 -200L2555 -226Q2488 -245 2452 -287.5Q2416 -330 2416 -388Q2416 -439 2442 -477Q2468 -515 2515 -536.5Q2562 -558 2623 -558Q2703 -558 2763.5 -520.5Q2824 -483 2849 -415L2738 -363Q2726 -397 2694.5 -417.5Q2663 -438 2623 -438Q2594 -438 2577.5 -426Q2561 -414 2561 -393Q2561 -382 2567 -373Q2573 -364 2586.5 -357Q2600 -350 2620 -344L2707 -318Q2775 -298 2811 -257.5Q2847 -217 2847 -158Q2847 -107 2820.5 -69Q2794 -31 2747 -9.5Q2700 12 2636 12ZM3160 6Q3061 6 3006.5 -47.5Q2952 -101 2952 -197V-416H2860V-546H2865Q2907 -546 2929.5 -567Q2952 -588 2952 -630V-670H3102V-546H3230V-416H3102V-207Q3102 -179 3112 -160.5Q3122 -142 3143 -133Q3164 -124 3195 -124Q3202 -124 3211 -125Q3220 -126 3230 -127V0Q3215 2 3196 4Q3177 6 3160 6ZM3541 12Q3454 12 3390 -26.5Q3326 -65 3291 -130Q3256 -195 3256 -274Q3256 -356 3292.5 -420Q3329 -484 3391 -521Q3453 -558 3531 -558Q3596 -558 3646 -537.5Q3696 -517 3730.5 -480Q3765 -443 3783 -394.5Q3801 -346 3801 -289Q3801 -273 3799.5 -257.5Q3798 -242 3794 -231H3385V-341H3709L3638 -289Q3648 -332 3637 -365.5Q3626 -399 3598.5 -418.5Q3571 -438 3531 -438Q3492 -438 3464 -419Q3436 -400 3422 -363Q3408 -326 3411 -273Q3407 -227 3422 -192Q3437 -157 3468 -137.5Q3499 -118 3543 -118Q3583 -118 3611.5 -134Q3640 -150 3656 -178L3776 -121Q3760 -81 3725.5 -51Q3691 -21 3644 -4.5Q3597 12 3541 12Z";

export function Logo({ className = "text-[1.4rem]" }: { className?: string }) {
  const id = useId();
  return (
    <span className={`inline-block leading-none text-logo-blue ${className}`} dir="ltr">
      <svg viewBox="31 -757 3770 773" role="img" aria-label={BRAND} className="block h-[1em] w-auto" fill="currentColor">
        <defs>
          <clipPath id={`${id}c`}>
            <path d={U} />
            <path d={REST} />
          </clipPath>
          <linearGradient id={`${id}g`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-logo-blue)" />
            <stop offset="0.3" stopColor="var(--color-logo-pink)" />
            <stop offset="0.55" stopColor="var(--color-logo-yellow)" />
            <stop offset="0.8" stopColor="var(--color-logo-green)" />
            <stop offset="1" stopColor="var(--color-logo-blue)" />
          </linearGradient>
        </defs>
        <path d={U} />
        <path d={REST} />
        <g clipPath={`url(#${id}c)`}>
          <rect className="logo-wave" x="31" y="-757" width="2600" height="773" fill={`url(#${id}g)`} />
        </g>
      </svg>
    </span>
  );
}
