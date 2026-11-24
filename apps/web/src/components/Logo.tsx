import { useId } from "react";
import { BRAND } from "@mamanona/shared";

/**
 * Logo : le mot « unkado » en bleu, seul, d'une seule couleur. Le « u » est dessiné comme une bouche qui sourit,
 * les autres lettres viennent de Plus Jakarta Sans ExtraBold (tracés, donc aucune police à charger).
 * De temps en temps (à l'affichage de la page, puis toutes les 6 secondes environ), les quatre couleurs de la barre
 * de chargement traversent les lettres, puis le logo redevient bleu (voir .logo-wave dans globals.css).
 */
export const LOGO_U = "M31 -547C31 -150 228 16 418 16S805 -150 805 -547H670C670 -312 548 -228 418 -228S166 -312 166 -547Z";
export const LOGO_REST = "M852 0V-546H992V-438L984 -462Q1003 -511 1045.5 -534.5Q1088 -558 1145 -558Q1207 -558 1253.5 -532Q1300 -506 1326 -459.5Q1352 -413 1352 -351V0H1202V-319Q1202 -351 1189.5 -374Q1177 -397 1154.5 -410Q1132 -423 1102 -423Q1073 -423 1050 -410Q1027 -397 1014.5 -374Q1002 -351 1002 -319V0ZM1451 0V-757H1601V-349L1786 -546H1971L1773 -326L1970 0H1800L1661 -233L1601 -167V0ZM2206 12Q2147 12 2104 -7Q2061 -26 2038 -61.5Q2015 -97 2015 -146Q2015 -192 2036 -227.5Q2057 -263 2100.5 -287Q2144 -311 2209 -321L2360 -345V-360Q2360 -391 2335.5 -412Q2311 -433 2269 -433Q2229 -433 2198.5 -411Q2168 -389 2154 -353L2034 -410Q2050 -456 2085 -489Q2120 -522 2169 -540Q2218 -558 2276 -558Q2345 -558 2398 -533Q2451 -508 2480.5 -463.5Q2510 -419 2510 -360V0H2370V-52Q2361 -42 2351 -35Q2322 -11 2286 0.5Q2250 12 2206 12ZM2360 -235 2236 -213Q2204 -207 2187 -192.5Q2170 -178 2170 -151Q2170 -126 2189 -112Q2208 -98 2236 -98Q2273 -98 2301 -114Q2329 -130 2344.5 -157.5Q2360 -185 2360 -218ZM2877 12Q2797 12 2734 -26Q2671 -64 2634.5 -129Q2598 -194 2598 -273Q2598 -353 2635 -417.5Q2672 -482 2735 -520Q2798 -558 2876 -558Q2936 -558 2983 -536Q3012 -521 3033 -500V-757H3183V0H3043V-52Q3018 -24 2981 -9Q2933 12 2877 12ZM2895 -123Q2936 -123 2967 -142Q2998 -161 3015.5 -195Q3033 -229 3033 -273Q3033 -317 3015.5 -351Q2998 -385 2967 -404Q2936 -423 2895 -423Q2854 -423 2821.5 -403.5Q2789 -384 2771 -350.5Q2753 -317 2753 -273Q2753 -229 2771 -195Q2789 -161 2821.5 -142Q2854 -123 2895 -123ZM3564 12Q3483 12 3416.5 -25Q3350 -62 3310.5 -126.5Q3271 -191 3271 -273Q3271 -356 3310.5 -420Q3350 -484 3416.5 -521Q3483 -558 3564 -558Q3645 -558 3711 -521Q3777 -484 3816.5 -420Q3856 -356 3856 -273Q3856 -191 3816.5 -126.5Q3777 -62 3711 -25Q3645 12 3564 12ZM3564 -123Q3605 -123 3635.5 -142Q3666 -161 3683.5 -195Q3701 -229 3701 -273Q3701 -317 3683.5 -350.5Q3666 -384 3635.5 -403.5Q3605 -423 3564 -423Q3523 -423 3492 -403.5Q3461 -384 3443.5 -350.5Q3426 -317 3426 -273Q3426 -229 3443.5 -195Q3461 -161 3492 -142Q3523 -123 3564 -123Z";

export function Logo({ className = "text-[1.4rem]" }: { className?: string }) {
  const id = useId();
  return (
    <span className={`inline-block leading-none text-logo-blue ${className}`} dir="ltr">
      <svg viewBox="31 -757 3825 773" role="img" aria-label={BRAND} className="block h-[1em] w-auto" fill="currentColor">
        <defs>
          <clipPath id={`${id}c`}>
            <path d={LOGO_U} />
            <path d={LOGO_REST} />
          </clipPath>
          <linearGradient id={`${id}g`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-logo-blue)" />
            <stop offset="0.3" stopColor="var(--color-logo-pink)" />
            <stop offset="0.55" stopColor="var(--color-logo-yellow)" />
            <stop offset="0.8" stopColor="var(--color-logo-green)" />
            <stop offset="1" stopColor="var(--color-logo-blue)" />
          </linearGradient>
        </defs>
        <path d={LOGO_U} />
        <path d={LOGO_REST} />
        <g clipPath={`url(#${id}c)`}>
          <rect className="logo-wave" x="31" y="-757" width="2600" height="773" fill={`url(#${id}g)`} />
        </g>
      </svg>
    </span>
  );
}
