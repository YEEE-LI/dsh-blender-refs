/**
 * Browser half of the Blender `@` reference bundle.
 *
 * Registers one `@` input-trigger source named `blender`. Candidates come from
 * the host half over `/blender-refs/candidates`; a pick inserts a chip whose
 * ref is `blender:<kind>/<name>` and that serializes to the canonical mention
 * `@[label](blender:<kind>/<name>)` the host half parses on submit.
 *
 * Drill works like a directory descent: a drillable row replaces the token with
 * `<kind>/<name>/` and the host half answers with that scope's contents. A
 * breadcrumb above the group walks back out.
 *
 * Plain JavaScript on purpose: the module table supplies React only if a
 * component is rendered, and this source renders rows the host already draws.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-blender-refs',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /* Blender's own outliner glyphs, inlined from release/datafiles/icons_svg in
       the Blender source tree (GPL-2.0-or-later). Fills are normalized to
       currentColor so each icon follows the host theme. */
    /* ICON_TABLE_START */
    const ICONS = {"error":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><g id=\"g1\"> <path id=\"path2\" d=\"m55.011717 620c-.689946-.004-1.325726.38513-1.634766 1.00195l-5.1875 10.3711c-.594248 1.18749.293094 2.62623 1.621094 2.62695h10.378906c1.327265-.00072 2.213373-1.43788 1.621094-2.625l-5.1875-10.37305c-.305304-.60937-.929719-.99735-1.611328-1.00195zm-1.011719 3h2v6h-2zm0 7h2v2h-2z\" fill=\"currentColor\" fill-rule=\"evenodd\" transform=\"matrix(100 0 0 100 -4700 -61900)\" /> </g></g>"},"file_folder":{"viewBox":"0 0 1600 1500","body":"<g fill=\"currentColor\"><g enable-background=\"new\" transform=\"matrix(100 0 0 100 -36200 -9400)\"><path d=\"m363.5 95c-.27613.00003-.49997.22387-.5.5v3.5h14v-1.5c-.00003-.27613-.22387-.49997-.5-.5h-8.5v-1.5c-.00003-.27613-.22387-.49997-.5-.5z\"/><path d=\"m363.5 100c-.27613.00003-.49997.22387-.5.5v7c.00003.27613.22387.49997.5.5h13c.27613-.00003.49997-.22387.5-.5v-7c-.00003-.27613-.22387-.49997-.5-.5z\"/></g></g>"},"geometry_nodes":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><g enable-background=\"new\" transform=\"matrix(100 0 0 100 -36184.072 -55583.925)\"><path d=\"m373.21906 563.36205c-2.04533 0-3.71335 1.66802-3.71335 3.71335 0 2.04534 1.66802 3.71336 3.71335 3.71336 2.04534 0 3.71336-1.66802 3.71336-3.71336 0-2.04533-1.66802-3.71335-3.71336-3.71335z\"/><path d=\"m364.3828 556.88974c-.8999 0-1.63379.73389-1.63379 1.6338 0 .89988.73389 1.6338 1.63379 1.6338.89991 0 1.6338-.7339 1.6338-1.6338s-.73389-1.6338-1.6338-1.6338z\" opacity=\".6\"/><path d=\"m366.50464 561.82783c-1.31395 0-2.38552 1.07155-2.38552 2.3855s1.07157 2.38555 2.38552 2.38555c1.31396 0 2.38553-1.07158 2.38553-2.38555 0-1.31395-1.07157-2.3855-2.38553-2.3855z\" opacity=\".85\"/><path d=\"m368.88012 557.69285c-1.06196 0-1.928.86602-1.928 1.92801 0 1.06192.86604 1.92798 1.928 1.92798 1.06195 0 1.92801-.86606 1.92801-1.92798 0-1.06195-.86606-1.92801-1.92801-1.92801z\" opacity=\".6\"/></g></g>"},"material":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m34 557c-3.860079 0-7 3.13992-7 7s3.139921 7 7 7 7-3.13992 7-7-3.139921-7-7-7zm0 1c3.305801 0 5.975833 2.65852 5.998047 5.95898-1.111503.94364-3.002682 2.04102-5.998047 2.04102v4c-3.319633 0-6-2.68037-6-6 0-.0145.0019-.0285.002-.043 1.111203.94401 3.000992 2.043 5.998 2.043z\" transform=\"matrix(-99.999621 0 0 99.999621 4199.9875 -55599.786318)\"/></g>"},"modifier":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m351.48242 557.01562-.96875.0156c-.0189.00026-.0378.002-.0566.004-2.58289.33067-4.57988 2.60038-4.45117 5.21484.0288.58487.23179 1.09854.44141 1.5957l-3.78516 3.78516c-.33708.30742-.60091.7293-.64063 1.23047-.0397.50117.17261 1.03979.625 1.49219.45357.45356.99596.65829 1.49219.61328.49624-.045.906-.30379 1.21485-.61328l3.80664-3.80664c.52791.22561 1.0693.4331 1.69336.45117 2.60313.0754 4.83493-1.87377 5.11328-4.46289.001-.0136.002-.0273.002-.041l.0215-.9668c.0105-.45102-.53451-.68424-.85351-.36523l-2.84386 2.83781h-1.58594l-1.70703-1.70703v-1.58594l2.84375-2.83789c.31756-.31766.0878-.86042-.36133-.85352z\" transform=\"matrix(100 0 0 100 -34100.366 -55599.425)\"/></g>"},"node_compositing":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><g enable-background=\"new\" fill-rule=\"evenodd\" transform=\"matrix(100 0 0 100 -44599.997 -53499.99)\"><path d=\"m451.5 536a.50005.50005 0 0 0 -.5.5v9a.50005.50005 0 0 0 .5.5h9a.50005.50005 0 0 0 .5-.5v-9a.50005.50005 0 0 0 -.5-.5zm.5 1h8v8h-8z\"/><path d=\"m449.49219 537.99219a.50005.50005 0 0 0 -.49219.50781v9a.50005.50005 0 0 0 .5.5h9a.50005.50005 0 1 0 0-1h-8.5v-8.5a.50005.50005 0 0 0 -.50781-.50781zm-2 2a.50005.50005 0 0 0 -.49219.50781v9a.50005.50005 0 0 0 .5.5h9a.50005.50005 0 1 0 0-1h-8.5v-8.5a.50005.50005 0 0 0 -.50781-.50781z\" opacity=\".6\"/><path d=\"m460.48438 536c-.12717.004-.248.0564-.3379.14648l-9 9c-.31479.315-.0918.85335.35352.85352h9c.27613-.00003.49997-.22387.5-.5v-9c.00011-.28235-.23341-.50879-.51562-.5z\"/></g></g>"},"node_material":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><g enable-background=\"new\" stroke-width=\"1.14286\" transform=\"matrix(87.5 0 0 87.5 -22387.636 -37525.1732)\"><path d=\"m257 430h16v16h-16z\" opacity=\"0\"/><path d=\"m496 535.9375c-2.73936 0-5.1213 1.56371-6.29102 3.84961-.49329.96401-.77148 2.05765-.77148 3.21289 0 3.89459 3.16791 7.0625 7.0625 7.0625s7.0625-3.16791 7.0625-7.0625-3.16791-7.0625-7.0625-7.0625zm0 1c3.35415 0 6.0625 2.70835 6.0625 6.0625s-2.70834 6.0625-6.0625 6.0625c-3.35415 0-6.0625-2.70835-6.0625-6.0625 0-.99492.23889-1.93072.66211-2.75781 1.00359-1.96124 3.04116-3.30469 5.40039-3.30469zm0 1.0625a.99999996.99999996 0 0 0 -1 1 .99999996.99999996 0 0 0 1 1 .99999996.99999996 0 0 0 1-1 .99999996.99999996 0 0 0 -1-1zm-2.82422 1.16211a1.0001001 1.0001001 0 0 0 -.6875.30469c-.61854.6208-1.06287 1.393-1.28906 2.24023a1.0001001 1.0001001 0 1 0 1.93164.51563c.13595-.50922.40262-.97353.77344-1.34571a1.0001001 1.0001001 0 0 0 -.72852-1.71484z\" fill-rule=\"evenodd\" transform=\"matrix(1.14286 0 0 1.14286 -301.857 -182.571)\"/></g></g>"},"nodetree":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><g enable-background=\"new\" transform=\"matrix(100 0 0 100 -32000 -53500)\"><path d=\"m324.60938 536c-.8565 0-1.60938.6483-1.60938 1.5v3c0 .8517.75288 1.5 1.60938 1.5h4.78124c.8565 0 1.60938-.6483 1.60938-1.5v-3c0-.8517-.75287-1.5-1.60938-1.5zm7.39062 1v3c.56267 0 1-.50398 1-1.03125v-.9375c0-.52717-.43731-1.03125-1-1.03125zm-7.53516 3a.50005.50005 0 0 1 .0352 0h5a.50005.50005 0 1 1 0 1h-5a.50030966.50030966 0 0 1 -.0352-1zm-1.85546 4c-.8565 0-1.60938.6483-1.60938 1.5v3c0 .8517.75288 1.5 1.60938 1.5h4.78124c.8565 0 1.60938-.6483 1.60938-1.5v-3c0-.8517-.75287-1.5-1.60938-1.5zm7.39062 2v3c.56267 0 1-.50398 1-1.03125v-.9375c0-.52717-.43731-1.03125-1-1.03125zm-7.53516 2a.50005.50005 0 0 1 .0352 0h5a.50005.50005 0 1 1 0 1h-5a.50030966.50030966 0 0 1 -.0352-1z\"/><path d=\"m332.5 307v1c.55917 0 .9084.14278 1.13281.36719s.36719.57364.36719 1.13281v5c0 .55917-.14278.9084-.36719 1.13281s-.57364.36719-1.13281.36719h-2v1h2c.73927 0 1.38886-.20918 1.83984-.66016s.66016-1.10057.66016-1.83984v-5c0-.73927-.20918-1.38886-.66016-1.83984s-1.10057-.66016-1.83984-.66016z\" opacity=\".7\" transform=\"translate(0 231)\"/></g></g>"},"outliner_collection":{"viewBox":"0 0 1700 1600","body":"<g fill=\"currentColor\"><g id=\"blender_collection\" fill=\"currentColor\"><path id=\"path1\" d=\"m1499.5309 100.43027-1299.9863.03711-.01171 299.99218s1299.68651 2.63656 1299.95121-.07812zm-1200.0234 399.99804.01562 799.92969 1099.99608.082-.0547-799.93357z\" transform=\"translate(.461255 99.540436)\"/></g><path id=\"path2\" d=\"m175.6648 99.948542c-48.15785-.323156-75.54556 25.527328-75.54725 76.532298l-.014 423.30849s57.2301.18883 99.92707.23534l.0469 822.68913c.69231 47.4171 25.65156 76.9025 76.74481 77.2317h1147.55127c51.7456 0 76.0346-27.6411 75.7384-77.572l-.054-822.45446c43.7336-.1314 99.986-.18248 99.986-.18248v-424.07111c0-51.0049-25.7441-76.054072-73.9019-75.730906zm24.55583 100.301818h1299.80377v299.88603l-1299.96685-.10128zm99.81 399.85649 1099.96687-.0725-.2031 800.44125-1099.80377-.1993z\" fill-opacity=\".5\" stroke-width=\"99.8344\"/><path id=\"handhold\" d=\"m700.40998 701.40838c-136.44824.30561-129.50035 200.27886 0 199.99996h299.03314c133.05938-.075 132.82888-199.92785 0-199.99996z\" fill-opacity=\".940455\" stroke-width=\".995635\"/></g>"},"outliner_ob_armature":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m160.5 431a1.5 1.5 0 0 0 -1.5 1.5 1.5 1.5 0 0 0 .0879.5h-4.56836a1.50015 1.50015 0 1 0 0 3h3.48046v1.94922c-1.31983 1.3363-2.47353 2.76999-2.9707 5.25586a1.50015 1.50015 0 1 0 2.9414.58984c.37009-1.85045.99513-2.60285 2.0293-3.6289 1.03417 1.02605 1.65921 1.77845 2.0293 3.6289a1.50015 1.50015 0 1 0 2.9414-.58984c-.49717-2.48587-1.65087-3.91956-2.9707-5.25586v-1.94922h3.48047a1.50015 1.50015 0 1 0 0-3h-2.53711c-.0387.18925-.094.37697-.17774.55664-.41009.87946-1.29524 1.44336-2.26562 1.44336a.50005.50005 0 1 1 0-1 1.5 1.5 0 0 0 .41406-.0586c.009-.002.0169-.005.0254-.008a1.5 1.5 0 0 0 .35157-.16211c.006-.004.0133-.006.0195-.01a1.5 1.5 0 0 0 .004-.002 1.5 1.5 0 0 0 .29102-.25c.009-.0103.0202-.0187.0293-.0293a1.5 1.5 0 0 0 .21484-.33008c.003-.006.007-.01.01-.0156.002-.005.004-.0104.006-.0156a1.5 1.5 0 0 0 .13431-.61871 1.5 1.5 0 0 0 -1.5-1.5z\" transform=\"matrix(100 0 0 100 -15200 -43001.1187)\"/></g>"},"outliner_ob_camera":{"viewBox":"0 0 1700 1700","body":"<g fill=\"currentColor\"><g enable-background=\"new\" transform=\"matrix(100 0 0 100 38900.00000000001 -184600.173)\"><path d=\"m-377.5 1847c-2.13972 0-3.85417 1.5351-4.30664 3.541-.63415-.8727-1.53397-1.541-2.69336-1.541-1.92708 0-3.5 1.573-3.5 3.5 0 1.9271 1.57294 3.5 3.5 3.5h7c2.47937 0 4.5-2.0207 4.5-4.5s-2.02063-4.5-4.5-4.5zm0 3c.82251 0 1.5.6775 1.5 1.5s-.67749 1.5-1.5 1.5-1.5-.6775-1.5-1.5.67749-1.5 1.5-1.5zm-7 1c.82251 0 1.5.6775 1.5 1.5s-.67749 1.5-1.5 1.5-1.5-.6775-1.5-1.5.67749-1.5 1.5-1.5zm7 0c-.28208 0-.5.2179-.5.5s.21792.5.5.5.5-.2179.5-.5-.21792-.5-.5-.5zm-3.94922.998c.00008.0007-.00008 0 0 0h-.05078a.50005006.50005006 0 0 0 .0508 0zm-3.05078 0c-.28208 0-.5.2179-.5.5s.21792.5.5.5.5-.2179.5-.5-.21792-.5-.5-.5z\"/><path d=\"m-385.50781 1856.9922a.50005.50005 0 0 0 -.49219.5078v1 1a.50005.50005 0 0 0 1 0v-.5h1v1.5c.00003.1326.0527.2597.14648.3535l1 1c.0937.094.22092.1465.35352.1465h5c.27613 0 .49997-.2239.5-.5v-4c-.00003-.2761-.22387-.5-.5-.5h-6c-.27613 0-.49997.2239-.5.5v.5h-1v-.5a.50005.50005 0 0 0 -.50781-.5078zm11.99219.01c-.10819 0-.21237.042-.29688.1094l-2.5 2c-.25044.2002-.25044.581 0 .7812l2.5 2c.32747.2621.81265.029.8125-.3906v-4c.00011-.2823-.23341-.5088-.51562-.5z\"/></g></g>"},"outliner_ob_curve":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m53.5 431a1.50015 1.50015 0 1 0 0 3h1.5c1.249468.006 2.332699.37671 3.013672.94141.682107.56564 1.059323 1.26298.988281 2.4707-.09036 1.53611-.972327 2.5432-2.498047 3.35351-1.525719.81032-3.632465 1.22991-5.447265 1.23438h-1.556641a1.50015 1.50015 0 1 0 0 3h1.5625.002c2.24072-.006 4.728077-.46126 6.845703-1.58594 2.117627-1.12468 3.928252-3.11228 4.087891-5.82617.120132-2.04228-.719411-3.83841-2.068359-4.95703-1.348949-1.11862-3.108979-1.6232-4.923829-1.63086h-.002z\" transform=\"matrix(100 0 0 100 -4699.4061 -43000)\"/></g>"},"outliner_ob_curves":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><g enable-background=\"new\" transform=\"matrix(100 0 0 100 45300.00000000001 -71000)\"><path d=\"m437 710h16v16h-16z\" fill-rule=\"evenodd\" opacity=\"0\" transform=\"scale(-1 1)\"/><path d=\"m-447.96289 710.98828a1.0001 1.0001 0 0 0 -.83789.41211c-3.30626 4.40835-3.18183 10.96743-3.18555 12.58399a1.0001 1.0001 0 1 0 2 .006c.004-1.64212.0934-7.79897 2.78711-11.39062a1.0001 1.0001 0 0 0 -.76367-1.61133zm4.97461 3.00195a1.0001 1.0001 0 0 0 -.69727.28125c-2.25424 2.12239-3.3739 3.98924-3.89062 5.64258-.51673 1.65335-.42383 3.04979-.42383 4.08594a1.0001 1.0001 0 1 0 2 0c0-1.13631-.0696-2.20308.33203-3.48828.40167-1.28521 1.28135-2.83224 3.35352-4.7832a1.0001 1.0001 0 0 0 -.67383-1.73829zm3.94531 4.00782a1.0001 1.0001 0 0 0 -.16797.0234c-2.45714.52828-4.78906 2.80717-4.78906 5.97855a1.0001 1.0001 0 1 0 2 0c0-2.17354 1.66808-3.68979 3.21094-4.02148a1.0001 1.0001 0 0 0 -.25391-1.98047z\"/></g></g>"},"outliner_ob_empty":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m11.455078 430.98242a1.50015 1.50015 0 0 0 -1.4765624 1.52149v6.3789l-3.5605468 3.56055a1.50015 1.50015 0 1 0 2.1210937 2.12109l3.5605465-3.56054h6.378907a1.50015 1.50015 0 1 0 0-3h-5.5v-5.5a1.50015 1.50015 0 0 0 -1.523438-1.52149z\" transform=\"matrix(100 0 0 100 -497.8314 -43000.3955)\"/></g>"},"outliner_ob_font":{"viewBox":"0 0 1500 1600","body":"<g fill=\"currentColor\"><path d=\"m180.25977 430.99023c-1.56005 0-2.83737.68503-4 1.32227-.15986.0876-.25939.25522-.25977.4375v1.75c-.002.58015.81953.69801.98047.14062.5477-1.86218 2.26129-2.69946 3.87109-2.56445.056.003.0879.0161.14258.0195 1.59419.19583 3.00586 1.28621 3.00586 3.65433v1.25h-4.17383c-1.71873 0-2.95078.48602-3.73828 1.26172-.7875.77569-1.09766 1.80326-1.09766 2.77539 0 1.37482.63393 2.43409 1.58008 3.07031.94615.63623 2.16713.89258 3.42969.89258 1.61266 0 3.42658-.64151 4.45508-1.56836.43191.42904.80166.78819 1.11328 1.03906.38759.31203.75096.5293 1.18164.5293h.75c.31531 0 .5-.25.5-.5s-.16406-.5-.5-.5c-.0833 0-.22505-.0571-.33398-.16602-.10894-.1089-.16602-.25065-.16602-.33398v-7c0-1.04167-.0843-2.5-1.08398-3.57617-1.37045-1.47528-2.91602-1.9336-5.65625-1.9336zm1.24023 7.00977h2.5v4.49023c-.8549.62028-1.60427.95721-2.2793 1.14844-.1561.0477-.30873.061-.46679.0977-.63626.10402-1.2211.10508-1.65821-.0742-1.00893-.41394-1.5957-1.45384-1.5957-2.66217 0-.63889.21654-1.3962.74414-1.97656s1.36697-1.02344 2.75586-1.02344z\" transform=\"matrix(100 0 0 100 -17399.511 -42999.5115)\"/></g>"},"outliner_ob_greasepencil":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m291.98438 431.0625c-1.31822 0-2.69153.28723-3.69727 1.29297a1.0001 1.0001 0 1 0 1.41406 1.41406c.49426-.49426 1.2483-.70703 2.28321-.70703a1.0001 1.0001 0 1 0 0-2zm-7.24024 3.04297c-.74589-.0115-1.46694.0868-2.13086.30664-1.32784.43972-2.4721 1.53683-2.61719 3.06055-.19518 2.0499.80702 3.49399 1.02735 4.3457.14607.56468.0225.72298-.18164.91797-.20413.19499-.61247.33203-.84961.33203a1.0001 1.0001 0 1 0 0 2c.76285 0 1.57391-.25956 2.23047-.88672.65655-.62715 1.03297-1.71849.73632-2.86523-.37187-1.43756-1.0944-2.37562-.97265-3.6543.0682-.71615.4403-1.08149 1.25586-1.35156.81556-.27008 2.03005-.27431 3.23242.0684 1.20237.34267 2.38417 1.01511 3.21875 1.95703.83458.94191 1.35114 2.12713 1.29297 3.68945-.0218.58526-.18864.77371-.37305.89453-.18441.12083-.50228.18156-.91016.0723-.65709-.17607-1.01294-.58503-1.30078-1.30274-.28784-.7177-.4082-1.70364-.4082-2.62695a1.0001 1.0001 0 1 0 -2 0c0 1.07669.11104 2.27463.55078 3.37109.43975 1.09647 1.30771 2.13309 2.64063 2.49024.84212.22565 1.76567.1664 2.52343-.33008.75729-.49617 1.23505-1.42269 1.2754-2.49219v-.002c.0762-2.06159-.66061-3.80964-1.79493-5.08984-1.1347-1.28064-2.63964-2.11968-4.16601-2.55469-.76319-.21751-1.53341-.33806-2.2793-.34961z\" transform=\"matrix(100 0 0 100 -27798.828 -43006.543)\"/></g>"},"outliner_ob_image":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m968.5 168.00021c.2761.00003.5.22387.5.5v13c0 .27613-.2239.49997-.5.5h-13c-.2761-.00003-.5-.22387-.5-.5v-13c0-.27613.2239-.49997.5-.5zm-10 2c-.8225 0-1.5.67749-1.5 1.5s.6775 1.5 1.5 1.5 1.5-.67749 1.5-1.5-.6775-1.5-1.5-1.5zm4.97656 3c-.1708.008-.32545.10335-.41015.25195l-4 7c-.1903.33312.05.74758.43359.74805h8c.3836-.00047.62389-.41493.43359-.74805l-4-7c-.093-.16311-.26943-.26042-.45703-.25195z\" fill-rule=\"evenodd\" opacity=\".99\" transform=\"matrix(-100 0 0 100 97000 -16700.021)\"/></g>"},"outliner_ob_lattice":{"viewBox":"0 0 1600 1500","body":"<g fill=\"currentColor\"><path d=\"m-76.5 394-3.751953.006c-.228491.001-.427071.15722-.482422.37891l-1.25 4.99414c-.07853.31517.159565.6204.484375.62095h3.75c.22922-.00036.428845-.15652.484375-.37891l1.25-5c.078641-.31522-.159491-.62057-.484375-.62109zm6 0-3.751953.006c-.228491.001-.427071.15722-.482422.37891l-1.25 4.99414c-.07853.31517.159565.6204.484375.62095h3.75c.22922-.00036.428845-.15652.484375-.37891l1.25-5c.078641-.31522-.159491-.62057-.484375-.62109zm-8 7-3.751953.006c-.228491.001-.427071.15722-.482422.37891l-1.25 4.99414c-.07853.31517.159565.6204.484375.62095h3.75c.22922-.00036.428845-.15652.484375-.37891l1.25-5c.078641-.31522-.159491-.62057-.484375-.62109zm6 0-3.751953.006c-.228491.001-.427071.15722-.482422.37891l-1.25 4.99414c-.07853.31517.159565.6204.484375.62095h3.75c.22922-.00036.428845-.15652.484375-.37891l1.25-5c.078641-.31522-.159491-.62057-.484375-.62109z\" transform=\"matrix(100 0 0 100 8499.998 -39300)\"/></g>"},"outliner_ob_light":{"viewBox":"0 0 1400 1700","body":"<g fill=\"currentColor\"><path d=\"m115.5 442a.50004997.50004997 0 1 0 0 1h5a.50004997.50004997 0 1 0 0-1zm0 2a.50004997.50004997 0 1 0 0 1h1.5v.5a.50004997.50004997 0 0 0 .5.5h1a.50004997.50004997 0 0 0 .5-.5v-.5h1.5a.50004997.50004997 0 1 0 0-1zm2.5-13c-3.2833 0-6 2.4414-6 5.5 0 1.7222 1.0876 3.2946 2.1465 4.3535.094.094.2209.1465.3535.1465h7c.1326 0 .2598-.053.3535-.1465.7109-.7108 1.4222-1.6513 1.8262-2.7148.1979-.5208.3203-1.0727.3203-1.6387 0-3.0586-2.7167-5.5-6-5.5zm-2.5098 5.0059c.1351 0 .2662.047.3633.1406l.8535.8535h2.586l.8535-.8535c.4712-.4506 1.1576.2358.707.707l-.8535.8535v1.793.5h-1v-.5-1.5h-2v1.5.5h-1v-.5-1.793l-.8535-.8535c-.302-.3119-.09-.8341.3437-.8476z\" transform=\"matrix(100 0 0 100 -11100 -43000)\"/></g>"},"outliner_ob_lightprobe":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m302.64518 431.00052a1.1251124 1.1233465 0 0 0 -.7734.3412l-1.5313 1.5269a1.1251124 1.1233465 0 1 0 1.5918 1.5874l1.5293-1.5269a1.1251124 1.1233465 0 0 0 -.8164-1.9286zm5.0977 0a1.1251124 1.1233465 0 0 0 -.7735.3393l-6.6289 6.6185a1.125572 1.1238054 0 1 0 1.5918 1.5893l2.1289-2.1256c.2384-1.1729 1.1734-2.1044 2.3477-2.344l2.1523-2.1489a1.1251124 1.1233465 0 0 0 -.8183-1.9286zm5.0996 0a1.1251124 1.1233465 0 0 0 -.7735.3393l-3.916 3.9099c.7144.3005 1.2901.8706 1.5996 1.5795l3.9063-3.9001a1.1251124 1.1233465 0 0 0 -.8164-1.9286zm0 5.0916a1.1251124 1.1233465 0 0 0 -.7735.3393l-2.123 2.1197c-.2257 1.2122-1.1902 2.1751-2.4043 2.4005l-2.1016 2.0983a1.1251124 1.1233465 0 1 0 1.5918 1.5873l6.627-6.6165a1.1251124 1.1233465 0 0 0 -.8164-1.9286zm-5.8418.9204c-.5601 0-.9917.4296-.9981.9867.01.5524.4434.9887.9981.9887s.9926-.4363.998-.9887c-.01-.5571-.438-.9867-.998-.9867zm-2.7656 2.149-3.8946 3.8884a1.1251124 1.1233465 0 1 0 1.5918 1.5873l3.8848-3.8786c-.7095-.3088-1.2808-.8846-1.582-1.5971zm8.6074 2.0202a1.1251124 1.1233465 0 0 0 -.7735.3413l-1.5293 1.5269a1.1251124 1.1233465 0 1 0 1.5899 1.5873l1.5293-1.5269a1.1251124 1.1233465 0 0 0 -.8164-1.9286z\" transform=\"matrix(100 0 0 100 -29899.72800000001 -42999.9518)\"/></g>"},"outliner_ob_mesh":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m28.5 431a1.50015 1.50015 0 0 0 -1.341797 2.16992l5.5 11a1.50015 1.50015 0 0 0 2.683594 0l5.5-11a1.50015 1.50015 0 0 0 -1.341797-2.16992zm2.425781 3h6.148438l-3.074219 6.14648z\" transform=\"matrix(100 0 0 100 -2600 -42999.9613)\"/></g>"},"outliner_ob_meta":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m100.45117 431c-.36065.005-.725199.0666-1.080078.1875-1.419514.48381-2.371094 1.8128-2.371094 3.3125a.50005006.50005006 0 1 1 -1 0c0-.53249.102694-1.04562.277344-1.52734-.0921.0103-.173784.0274-.277344.0273-3.307786 0-6 2.69221-6 6s2.692214 6 6 6 6.000002-2.69221 6.000002-6v-.002c-.00047-.11093.014-.19694.0332-.27344-.83987.3046-1.77022.36483-2.67578.12695a.50005006.50005006 0 1 1 .253906-.96679c1.450494.38101 2.978064-.20116 3.806644-1.45118.82858-1.25001.7694-2.88277-.14649-4.07031-.68691-.89068-1.73836-1.37897-2.82031-1.36328z\" transform=\"matrix(100 0 0 100 -8900.0586 -42999.9752)\"/></g>"},"outliner_ob_pointcloud":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><g enable-background=\"new\" transform=\"matrix(94.937409 0 0 100.59849 -6441.0006 -28432.589)\"><path d=\"m71.893099 283.6795c1.650931 0 3.000001 1.34907 3.000001 3s-1.34907 3-3.000001 3c-1.65093 0-3-1.34907-3-3s1.34907-3 3-3z\"/><path d=\"m80.620438 287.72696c1.65093 0 3 1.34907 3 3s-1.34907 3-3 3-3-1.34907-3-3 1.34907-3 3-3z\"/><path d=\"m73.284414 291.52146c1.650931 0 3.000001 1.34907 3.000001 3s-1.34907 3-3.000001 3c-1.65093 0-3-1.34907-3-3s1.34907-3 3-3z\"/></g></g>"},"outliner_ob_speaker":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m222 431c-.1326.00002-.25976.0527-.35352.14648l-2.85351 2.85352h-2.29297c-.27613.00003-.49997.22387-.5.5v7c.00003.27613.22387.49997.5.5h2.29297l2.85351 2.85352c.0938.0938.22092.14646.35352.14648h.5c.27613-.00003.49997-.22387.5-.5v-12.71875-.28125c-.00003-.27613-.22387-.49997-.5-.5zm6.4668 2.01562a.50005.50005 0 0 0 -.42188.72071c1.27607 2.70648 1.27328 5.84072-.008 8.54492a.50017783.50017783 0 1 0 .9043.42773c1.40867-2.97397 1.41099-6.42391.008-9.40039a.50005.50005 0 0 0 -.48242-.29297zm-2.86133.9375a.50005.50005 0 0 0 -.43359.74219c1.10286 2.06013 1.1045 4.5334.006 6.59571a.50023236.50023236 0 1 0 .88282.4707c1.25518-2.35583 1.25221-5.18378-.008-7.53711a.50005.50005 0 0 0 -.44726-.27149z\" transform=\"matrix(100 0 0 100 -21499.98 -43000)\"/></g>"},"outliner_ob_surface":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m199.50586 431c-.31034.00027-.5455.28021-.49219.58594.36378 2.06995.21088 3.24033-.13086 3.98828-.34174.74794-.89741 1.14621-1.5625 1.65234-.66509.50614-1.42742 1.12518-1.87304 2.24414s-.57595 2.68203-.19141 5.10742c.0385.24306.24806.422.49414.42188h8.75586c.30739.00014.54213-.27449.49414-.57812-.36857-2.32471-.21903-3.70089.13086-4.58204.34989-.88114.89751-1.32255 1.54492-1.8164s1.4068-1.03318 1.86328-2.03516.58623-2.39428.20313-4.57422c-.04176-.23922-.24935-.41386-.49219-.41406z\" transform=\"matrix(100 0 0 100 -19399.82 -43000)\"/></g>"},"outliner_ob_volume":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m139.512 94.8218c-.39468.0302-.78775.12022-1.16797.27148-1.52086.60507-2.52148 2.07999-2.52148 3.716796-.00076.0448.004.0894.0156.13281-.36519.0927-.72282.22834-1.0586.42774-1.44139.855954-2.17088 2.516884-1.8789 4.144534-.68715.57705-1.10816 1.44799-1.07617 2.39648.0502 1.48769 1.19214 2.71921 2.67187 2.88086 1.39818.15274 2.69975-.69789 3.15234-2.00781.89605.0388 1.7697-.22225 2.49805-.74609 1.07373.85551 2.55788 1.01607 3.78907.37695 1.3017-.67573 2.04373-2.09602 1.85741-3.55078-.16328-1.27499-1.01005-2.34261-2.17967-2.80664.45466-1.382424.13144-2.9211-.88477-3.9961-.56221-.59473-1.27728-.98709-2.04298-1.15625-.38285-.0846-.77914-.11418-1.17382-.084z\" transform=\"matrix(100 0 0 100 -13082.221 -9381.02299999999)\"/></g>"},"properties":{"viewBox":"0 0 1600 1600","body":"<g fill=\"currentColor\"><path d=\"m71.5 536c-1.3819 0-2.5 1.1181-2.5 2.5v1c0 1.3818 1.118 2.5 2.5 2.5h9c1.382 0 2.5-1.1182 2.5-2.5v-1c0-1.3857-1.13452-2.48443-2.51172-2.48633zm3.5 1.00586 5.48633.008c.8628 0 1.51367.63203 1.51367 1.48633v1c0 .8578-.642 1.5-1.5 1.5h-5.5zm-3.5 6.99414c-1.3819 0-2.5 1.1181-2.5 2.5v1c0 1.3818 1.118 2.5 2.5 2.5h9c1.382 0 2.5-1.1182 2.5-2.5v-1c0-1.3857-1.13452-2.48443-2.51172-2.48633zm6.50977 1.00977 2.47656.004c.8628 0 1.51367.63203 1.51367 1.48633v1c0 .8578-.642 1.5-1.5 1.5h-2.5z\" transform=\"matrix(100 0 0 100 -6800 -53500)\"/></g>"},"scene":{"viewBox":"0 0 1600 1500","body":"<g fill=\"currentColor\"><g enable-background=\"new\" transform=\"matrix(100 0 0 100 -33000 -77599.996)\"><path d=\"m334.5 777c-.15738-.0003-.30571.0735-.40039.19922l-1.34961 1.80078h-.75c-.54535 0-1 .45465-1 1v9c0 .54535.45465 1 1 1h12c.54535 0 1-.45465 1-1v-9c0-.54535-.45465-1-1-1h-3.75l-1.34961-1.80078c-.09468-.12571-.24301-.19952-.40039-.19922zm1 1h2c.27613.00003.49997.22387.5.5v1c-.00003.27613-.22387.49997-.5.5h-2c-.27613-.00003-.49997-.22387-.5-.5v-1c.00003-.27613.22387-.49997.5-.5zm-3.5 3h9v7h-9v-6.5zm11 1c.54636 0 1 .45364 1 1s-.45364 1-1 1-1-.45364-1-1 .45364-1 1-1zm0 4c.54636 0 1 .45364 1 1s-.45364 1-1 1-1-.45364-1-1 .45364-1 1-1z\"/><path d=\"m333.5 782a.50005006.50005006 0 1 0 0 1h6.00195a.50005006.50005006 0 1 0 0-1zm0 2a.50005006.50005006 0 1 0 0 1h6.00195a.50005006.50005006 0 1 0 0-1zm0 2a.50005006.50005006 0 1 0 0 1h6.00195a.50005006.50005006 0 1 0 0-1z\" opacity=\".2\"/><path d=\"m342.50195 777c-.67617-.01-.67617 1.00957 0 1h1c.67617.01.67617-1.00957 0-1z\" opacity=\".8\"/></g></g>"}}
    /* ICON_TABLE_END */

    const iconCache = new Map()

    /**
     * @param {string} token - a glyph name from the host half.
     * @returns a React component drawing it, or undefined when unknown.
     */
    function iconComponent(token) {
      if (!Object.hasOwn(ICONS, token)) return undefined
      const cached = iconCache.get(token)
      if (cached !== undefined) return cached
      const icon = ICONS[token]
      const component = function BlenderIcon({ size = 14 }) {
        return h('svg', {
          width: size,
          height: size,
          viewBox: icon.viewBox,
          'aria-hidden': true,
          focusable: 'false',
          dangerouslySetInnerHTML: { __html: icon.body },
        })
      }
      component.displayName = `BlenderIcon(${token})`
      iconCache.set(token, component)
      return component
    }

    /**
     * Swap the host half's glyph token for the component the menu renders.
     * @param {object} row - one candidate.
     * @returns the same candidate with a component icon, or unchanged.
     */
    function withIcon(row) {
      if (row === null || typeof row !== 'object' || typeof row.blenderIcon !== 'string') return row
      const icon = iconComponent(row.blenderIcon)
      return icon === undefined ? row : { ...row, icon }
    }

    /** A drilled scope, kept in sync with the host half's SCOPE pattern. */
    const SCOPE = /^(project|loose|materials|compositor|object|collection|material|gn)\/([^/]*)\/?(.*)$/u

    /**
     * @param {string} text - maybe percent-encoded segment.
     * @returns the decoded segment, or the input when it is not valid encoding.
     */
    function decode(text) {
      try {
        return decodeURIComponent(text)
      } catch {
        return text
      }
    }

    /** Characters that would close a mention's delimiters, as percent escapes. */
    const MENTION_CODES = {
      '%': '%25',
      '\\': '%5C',
      '[': '%5B',
      ']': '%5D',
      '(': '%28',
      ')': '%29',
      '\n': '%0A',
    }

    /**
     * Protect a Blender name inside `@[label](blender:key)`; a `)`, `]` or
     * newline in a name would otherwise cut the mention apart.
     * @param {string} text - raw label or key.
     * @returns the escaped text.
     */
    function escapeMention(text) {
      return String(text).replace(/[%\\\[\]()\n]/g, c => MENTION_CODES[c])
    }

    /**
     * Breadcrumb of the open drill scope; synchronous because the pipeline polls it per hit.
     * @param {string} query - live text after `@`.
     * @returns crumbs, or undefined at the top level.
     */
    function crumbsFor(query) {
      const scope = SCOPE.exec(query)
      if (scope === null) return undefined
      const [, kind, encodedName, rest] = scope
      if (kind === 'project') {
        return [{ label: '项目', value: 'project/', current: true }]
      }
      /* Nameless folders: their own level is the crumb, nothing above but 项目. */
      if (kind === 'loose') {
        return [
          { label: '项目', value: 'project/' },
          { label: '未归类物体', value: 'loose/', current: true },
        ]
      }
      if (kind === 'materials') {
        return [
          { label: '项目', value: 'project/' },
          { label: '材质', value: 'materials/', current: true },
        ]
      }
      if (kind === 'compositor') {
        /* The folder level carries no name; a named level is one compositor. */
        const folder = { label: '合成', value: 'compositor/' }
        if (encodedName === '' || ((rest ?? '') === '' && !query.endsWith('/'))) {
          return [{ label: '项目', value: 'project/' }, { ...folder, current: true }]
        }
        return [
          { label: '项目', value: 'project/' },
          folder,
          { label: decode(encodedName), value: `compositor/${encodedName}/`, current: true },
        ]
      }
      const name = decode(encodedName)
      /* Matches the host half: a path that lost its trailing separator and
         carries no filter text reads as the level above, which is how Backspace
         walks up; typed text after the separator stays in the scope. */
      const incomplete = encodedName === ''
        || ((rest ?? '') === '' && !query.endsWith('/'))
        || (kind === 'gn' && (rest ?? '').split('/')[0] === '')
      if (incomplete) {
        if (kind === 'gn' && encodedName !== '') {
          return [
            { label: '项目', value: 'project/' },
            { label: name, value: `object/${encodedName}/`, current: true },
          ]
        }
        return [{ label: '项目', value: 'project/', current: true }]
      }
      if (kind === 'gn') {
        /* `gn/<object>/<modifier>/`: the object level is where it was opened. */
        const modifier = decode((rest ?? '').split('/')[0])
        return [
          { label: '项目', value: 'project/' },
          { label: name, value: `object/${encodedName}/` },
          { label: modifier, value: `gn/${encodedName}/${rest ?? ''}`, current: true },
        ]
      }
      const trail = [
        { label: '项目', value: 'project/' },
        { label: name, value: `${kind}/${encodedName}/` },
      ]
      trail[trail.length - 1].current = true
      return trail
    }

    /**
     * @param {string} value - opaque candidate payload written by the host half.
     * @returns {{ ref: string, clipboard?: string, appearance?: string, drill?: string } | undefined}
     */
    function parsePayload(value) {
      if (typeof value !== 'string' || value.length === 0) return undefined
      try {
        const parsed = JSON.parse(value)
        return parsed !== null && typeof parsed === 'object' && typeof parsed.ref === 'string'
          ? parsed
          : undefined
      } catch {
        return undefined
      }
    }

    /**
     * @param {string} ref - `blender:<kind>/<name>`.
     * @returns the trailing name, used when no pick-time label is cached.
     */
    function fallbackLabel(ref) {
      const at = ref.lastIndexOf('/')
      return at < 0 ? ref : ref.slice(at + 1)
    }

    /**
     * @param {unknown} appearance - candidate-supplied glyph token.
     * @returns one of the three tokens the composer accepts.
     */
    function safeAppearance(appearance) {
      return appearance === 'folder' || appearance === 'session' ? appearance : 'file'
    }

    /**
     * @param {string} reason - why the host half could not answer.
     * @returns a non-insertable row so a broken link still explains itself.
     */
    function offlineRow(reason) {
      return withIcon({
        name: 'Blender 不可用',
        label: 'Blender 不可用',
        description: reason,
        icon: 'file',
        blenderIcon: 'error',
        section: 'Blender',
        value: JSON.stringify({ ref: 'blender:offline', clipboard: '', appearance: 'file' }),
      })
    }

    /* ---------------------------------------------------------------------
     * Settings section for 插件 → 已安装插件 → blender 引用.
     *
     * The page renders `plugins.detail.section` for every package, so this
     * returns null unless the open package is this bundle. Everything shown
     * here is written through the host's own /settings route, which keeps the
     * values in blender-refs-settings.json beside the usage history.
     * ------------------------------------------------------------------- */
    const PACKAGE_NAME = '@local/dsh-blender-refs'

    const labelStyle = { fontSize: 12, opacity: 0.7 }
    const rowStyle = {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '6px 8px',
      borderRadius: 6,
      border: '1px solid',
      borderColor: 'color-mix(in srgb, currentColor 14%, transparent)',
      background: 'color-mix(in srgb, currentColor 4%, transparent)',
      cursor: 'grab',
      fontSize: 13,
      userSelect: 'none',
    }
    const inputStyle = {
      width: 120,
      padding: '4px 6px',
      fontSize: 13,
      borderRadius: 6,
      border: '1px solid',
      borderColor: 'color-mix(in srgb, currentColor 22%, transparent)',
      background: 'transparent',
      color: 'inherit',
    }
    const fieldStyle = {
      display: 'grid',
      gridTemplateColumns: '150px 1fr',
      alignItems: 'center',
      gap: 8,
      marginBottom: 8,
    }

    /** Order shown by the draggable list: known sections first, in saved order. */
    function orderedSections(settings) {
      const known = Array.isArray(settings?.sections) ? settings.sections : []
      const saved = Array.isArray(settings?.sectionOrder) ? settings.sectionOrder : []
      const byName = new Map(known.map(section => [section.name, section]))
      const ordered = saved.filter(name => byName.has(name)).map(name => byName.get(name))
      for (const section of known) {
        if (!saved.includes(section.name)) ordered.push(section)
      }
      return ordered
    }

    function SettingsBody() {
      const [settings, setSettings] = React.useState(undefined)
      const [status, setStatus] = React.useState('idle')
      const dragIndex = React.useRef(-1)

      React.useEffect(() => {
        let alive = true
        fetch('/blender-refs/settings')
          .then(response => response.json())
          .then(json => { if (alive) setSettings(json) })
          .catch(() => { if (alive) setStatus('error') })
        return () => { alive = false }
      }, [])

      if (settings === undefined) {
        return h('p', { style: labelStyle }, status === 'error' ? '读取设置失败' : '正在读取设置…')
      }

      const save = async (patch) => {
        setStatus('saving')
        try {
          const response = await fetch('/blender-refs/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(patch),
          })
          if (!response.ok) throw new Error(String(response.status))
          setSettings(await response.json())
          setStatus('saved')
        } catch {
          setStatus('error')
        }
      }

      const setField = (key, value) => setSettings(previous => ({ ...previous, [key]: value }))
      const sections = orderedSections(settings)

      const onDragStart = index => (event) => {
        dragIndex.current = index
        event.dataTransfer.effectAllowed = 'move'
        /* Firefox refuses to start a drag without payload. */
        event.dataTransfer.setData('text/plain', String(index))
      }
      const onDragOver = index => (event) => {
        event.preventDefault()
        const from = dragIndex.current
        if (from < 0 || from === index) return
        const next = [...sections]
        const [moved] = next.splice(from, 1)
        next.splice(index, 0, moved)
        dragIndex.current = index
        setSettings(previous => ({ ...previous, sectionOrder: next.map(section => section.name) }))
      }
      const onDrop = () => {
        dragIndex.current = -1
        save({ sectionOrder: sections.map(section => section.name) })
      }
      const move = (index, delta) => {
        const target = index + delta
        if (target < 0 || target >= sections.length) return
        const next = [...sections]
        const [moved] = next.splice(index, 1)
        next.splice(target, 0, moved)
        save({ sectionOrder: next.map(section => section.name) })
      }

      return h('div', { style: { display: 'grid', gap: 18 } }, [
        h('section', { key: 'fields', style: { display: 'grid', gap: 10 } }, [
          h('h4', { key: 'title', style: { margin: 0, fontSize: 13, fontWeight: 600 } }, '连接'),
          h('div', { key: 'server', style: fieldStyle }, [
            h('span', { key: 'label', style: labelStyle }, 'MCP 服务器名'),
            h('input', {
              key: 'input',
              style: inputStyle,
              value: settings.serverName ?? '',
              onChange: event => setField('serverName', event.currentTarget.value),
            }),
          ]),
          h('div', { key: 'port', style: fieldStyle }, [
            h('span', { key: 'label', style: labelStyle }, 'Blender 端口'),
            h('input', {
              key: 'input',
              type: 'number',
              min: 1,
              max: 65535,
              style: inputStyle,
              value: settings.port ?? 9876,
              onChange: event => setField('port', Number(event.currentTarget.value)),
            }),
          ]),
          h('h4', { key: 'usage-title', style: { margin: '6px 0 0', fontSize: 13, fontWeight: 600 } }, '最近使用'),
          h('div', { key: 'recent', style: fieldStyle }, [
            h('span', { key: 'label', style: labelStyle }, '「最近使用」条数'),
            h('input', {
              key: 'input',
              type: 'number',
              min: 0,
              max: 20,
              style: inputStyle,
              value: settings.recentCount ?? 0,
              onChange: event => setField('recentCount', Number(event.currentTarget.value)),
            }),
          ]),
          h('div', { key: 'frequent', style: fieldStyle }, [
            h('span', { key: 'label', style: labelStyle }, '「最常使用」条数'),
            h('input', {
              key: 'input',
              type: 'number',
              min: 0,
              max: 20,
              style: inputStyle,
              value: settings.frequentCount ?? 0,
              onChange: event => setField('frequentCount', Number(event.currentTarget.value)),
            }),
          ]),
          h('div', { key: 'favorites', style: fieldStyle }, [
            h('span', { key: 'label', style: labelStyle }, '「收藏」上限'),
            h('input', {
              key: 'input',
              type: 'number',
              min: 0,
              max: 20,
              style: inputStyle,
              value: settings.maxFavorites ?? 0,
              onChange: event => setField('maxFavorites', Number(event.currentTarget.value)),
            }),
          ]),
          h('p', { key: 'hint', style: { ...labelStyle, margin: 0 } }, '填 0 隐藏对应分组。收藏、最近使用、最常使用都按 .blend 项目分别记录。'),
        ]),
        h('section', { key: 'order', style: { display: 'grid', gap: 8 } }, [
          h('h4', { key: 'title', style: { margin: 0, fontSize: 13, fontWeight: 600 } }, '@ 菜单分类顺序'),
          h('p', { key: 'hint', style: { ...labelStyle, margin: 0 } }, '拖动调整，松手即保存。'),
          h('div', { key: 'list', style: { display: 'grid', gap: 6 } }, sections.map((section, index) => h('div', {
            key: section.name,
            draggable: true,
            style: rowStyle,
            onDragStart: onDragStart(index),
            onDragOver: onDragOver(index),
            onDrop,
            onDragEnd: () => { dragIndex.current = -1 },
          }, [
            h('span', { key: 'grip', style: { opacity: 0.45, fontSize: 14 } }, '⠿'),
            h('span', { key: 'label', style: { flex: 1 } }, section.label ?? section.name),
            h('button', {
              key: 'up',
              type: 'button',
              title: '上移',
              onClick: () => move(index, -1),
              style: { background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 12 },
            }, '↑'),
            h('button', {
              key: 'down',
              type: 'button',
              title: '下移',
              onClick: () => move(index, 1),
              style: { background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 12 },
            }, '↓'),
          ]))),
        ]),
        h('section', { key: 'actions', style: { display: 'flex', alignItems: 'center', gap: 10 } }, [
          h('button', {
            key: 'save',
            type: 'button',
            onClick: () => save({
              serverName: settings.serverName,
              port: settings.port,
              recentCount: settings.recentCount,
              frequentCount: settings.frequentCount,
              maxFavorites: settings.maxFavorites,
            }),
            disabled: status === 'saving',
            style: { ...inputStyle, width: 'auto', padding: '5px 14px', cursor: 'pointer' },
          }, status === 'saving' ? '保存中…' : '保存'),
          h('button', {
            key: 'clear',
            type: 'button',
            onClick: async () => {
              setStatus('clearing')
              try {
                const response = await fetch('/blender-refs/usage/clear', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: '{}',
                })
                if (!response.ok) throw new Error(String(response.status))
                setStatus('cleared')
              } catch {
                setStatus('error')
              }
            },
            style: { ...inputStyle, width: 'auto', padding: '5px 14px', cursor: 'pointer' },
          }, '清空使用记录'),
          h('span', { key: 'status', style: labelStyle },
            status === 'saved' ? '已保存'
              : status === 'clearing' ? '正在清空…'
                : status === 'cleared' ? '已清空'
                  : status === 'error' ? '操作失败' : ''),
        ]),
      ])
    }

    function SettingsSection(props) {
      const subject = props === undefined || props === null ? undefined : props.subject
      if (subject?.pkg?.name !== PACKAGE_NAME) return null
      return h(SettingsBody, null)
    }

    return {
      inject: ['inputTriggers'],
      apply(ctx) {
        /* The settings section is independent of the MCP trigger source; the
           slots service is looked up rather than injected so its absence cannot
           keep the @ menu from registering. */
        const slots = ctx.get('slots')
        if (slots !== undefined) {
          ctx.effect(
            () => slots.inject('plugins.detail.section', () => slots.register({
              name: 'plugins.detail.section',
              id: 'blender-refs.settings',
              order: 40,
            }, SettingsSection)),
            'blender-refs: plugin settings section',
          )
        }
        const inputTriggers = ctx.get('inputTriggers')
        if (inputTriggers === undefined) return
        /* Pick-time labels keyed by ref; the codec runs at submit, after the rows are gone. */
        const labels = new Map()

        /*
         * The trigger contract reports a left click and Enter identically: both
         * arrive as `pick` with `via: 'menu'`. This menu treats the pointer as
         * the drill gesture, so the press is timed here rather than guessed.
         */
        let pointerDownAt = 0
        /* Only a press on a menu row counts: clicking the composer (or anywhere
           else) and then pressing Enter within the window must still read as a
           keyboard pick. */
        /* ------------------------------------------------------------------
         * 收藏: every row ends with a star at its far right.
         *
         * The row is rendered by the input-trigger plugin and its trailing
         * area (the 进入目录 hint) sits between the description and the edge,
         * so a React node inside `description` slides left when that hint
         * appears. Instead the star is appended to the row element itself,
         * after the hint: the layout keeps it at the right edge, and the hint
         * grows to its left.
         * ---------------------------------------------------------------- */
        const lexiconListeners = new Set()
        /* The rows of the latest fetch, indexed the way the menu indexes them. */
        let starRows = []
        let starFrame = 0
        let starObserver

        /**
         * Re-pull the menu after a favorite changed: the source's lexicon
         * subscription is the input-trigger contract's refresh hook.
         */
        function notifyLexicon() {
          for (const listener of lexiconListeners) {
            try {
              listener()
            } catch {
              /* a disposed controller must not break the toggle */
            }
          }
        }

        /** Repaint one star from the current state. */
        function paintStar(star, favorite) {
          star.textContent = favorite ? '★' : '☆'
          star.setAttribute('data-favorite', favorite ? 'true' : 'false')
          star.style.color = favorite ? '#f5b301' : 'currentColor'
          star.style.opacity = favorite ? '1' : '0.4'
        }

        /**
         * Show a short message at the bottom right. Our own node, so no host
         * API is needed and nothing is left behind.
         * @param text - the message.
         */
        function showToast(text) {
          try {
            if (typeof document?.createElement !== 'function' || document.body === undefined) return
            const node = document.createElement('div')
            node.textContent = text
            const style = node.style
            style.position = 'fixed'
            style.right = '16px'
            style.bottom = '16px'
            style.padding = '8px 14px'
            style.borderRadius = '8px'
            style.background = 'rgba(24, 24, 28, 0.94)'
            style.color = '#fff'
            style.fontSize = '12px'
            style.lineHeight = '18px'
            style.zIndex = '2147483000'
            style.pointerEvents = 'none'
            style.opacity = '0'
            style.transition = 'opacity 150ms ease'
            document.body.appendChild(node)
            if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => { node.style.opacity = '1' })
            else node.style.opacity = '1'
            setTimeout(() => {
              node.style.opacity = '0'
              setTimeout(() => { if (typeof node.remove === 'function') node.remove() }, 260)
            }, 2200)
          } catch {
            /* feedback is best effort */
          }
        }

        /**
         * Toggle one favorite from its star element.
         * @param star - the star span.
         */
        async function toggleStar(star) {
          const ref = star.getAttribute('data-blender-star')
          if (typeof ref !== 'string' || ref.length === 0) return
          const wasFavorite = star.getAttribute('data-favorite') === 'true'
          paintStar(star, !wasFavorite)
          try {
            const response = await fetch('/blender-refs/favorite', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              keepalive: true,
              body: JSON.stringify({
                ref,
                label: star.getAttribute('data-blender-label') ?? ref,
                payload: star.getAttribute('data-blender-payload') ?? '{}',
                ...(star.getAttribute('data-blender-icon') ? { icon: star.getAttribute('data-blender-icon') } : {}),
              }),
            })
            const result = await response.json()
            if (result !== null && typeof result === 'object' && typeof result.favorite === 'boolean') {
              paintStar(star, result.favorite)
            }
            if (result?.reason === 'limit') {
              star.title = `收藏已满（最多 ${result.max} 个），先取消一个`
              showToast(`收藏已满（最多 ${result.max} 个），先取消一个再收藏`)
            } else if (result?.reason === 'disabled') {
              star.title = '收藏已在设置里关闭（上限 0）'
              showToast('收藏已在设置里关闭：把「收藏」上限改成大于 0')
            }
            notifyLexicon()
          } catch {
            paintStar(star, wasFavorite)
          }
        }

        /**
         * Build the star for one row.
         * @param row - the candidate the menu drew.
         * @returns the star element, or undefined when the row has no reference.
         */
        function makeStar(row) {
          const parsed = parsePayload(row?.value)
          if (parsed === undefined || typeof parsed.ref !== 'string' || parsed.ref.length === 0) return undefined
          if (parsed.ref === 'blender:offline') return undefined
          const favorite = row.favorite === true
          const star = document.createElement('span')
          star.setAttribute('data-blender-star', parsed.ref)
          star.setAttribute('data-blender-label', row.label ?? row.name ?? '')
          star.setAttribute('data-blender-payload', row.value)
          if (typeof row.blenderIcon === 'string') star.setAttribute('data-blender-icon', row.blenderIcon)
          star.setAttribute('data-favorite', favorite ? 'true' : 'false')
          star.setAttribute('role', 'button')
          star.setAttribute('aria-label', favorite ? '取消收藏' : '收藏')
          star.title = favorite ? '取消收藏' : '收藏'
          const style = star.style
          style.flex = 'none'
          style.marginLeft = '8px'
          style.marginRight = '2px'
          style.cursor = 'pointer'
          style.fontSize = '17px'
          style.lineHeight = '20px'
          style.userSelect = 'none'
          star.textContent = favorite ? '★' : '☆'
          star.style.color = favorite ? '#f5b301' : 'currentColor'
          star.style.opacity = favorite ? '1' : '0.4'
          /* The row picks on mousedown, so both events are kept from it. */
          const stop = (event) => {
            event.preventDefault()
            event.stopPropagation()
            if (event.type === 'mousedown') void toggleStar(star)
          }
          star.addEventListener('mousedown', stop, true)
          star.addEventListener('click', stop, true)
          return star
        }

        /** Add missing stars to the rows currently in the DOM. */
        function paintStars() {
          starFrame = 0
          if (starRows.length === 0) return
          if (typeof document?.querySelectorAll !== 'function') return
          const options = document.querySelectorAll('[role="option"]')
          /* No rows yet: React may not have committed this frame, so keep the
             rows and let the next mutation observer tick retry. */
          if (options.length === 0) return
          const prefix = 'dsh-slash-option-blender-'
          for (const option of options) {
            const id = option.id
            if (typeof id !== 'string' || !id.startsWith(prefix)) continue
            if (option.querySelector('[data-blender-star]') !== null) continue
            const index = Number(id.slice(prefix.length))
            const row = starRows[index]
            if (row === undefined) continue
            /* New results may be in flight while old rows are still on screen;
               a label mismatch means this row is not that candidate yet. */
            const label = String(row.label ?? row.name ?? '')
            const text = typeof option.textContent === 'string' ? option.textContent : ''
            if (label.length > 0 && text.length > 0 && !text.includes(label)) continue
            const star = makeStar(row)
            if (star === undefined) continue
            option.appendChild(star)
          }
        }

        /** Schedule one pass after the menu has rendered. */
        function queueStars() {
          if (starFrame !== 0) return
          if (typeof requestAnimationFrame !== 'function') return
          starFrame = requestAnimationFrame(paintStars)
        }

        /**
         * Remember the rows the menu is about to draw.
         * @param rows - the candidate list returned to the menu.
         */
        function trackStars(rows) {
          starRows = Array.isArray(rows) ? rows : []
          queueStars()
        }

        const markPointer = (event) => {
          const target = event?.target
          if (target === undefined || target === null || typeof target !== 'object') return
          const option = typeof target.closest === 'function' ? target.closest('[role="option"]') : null
          if (option !== null) pointerDownAt = Date.now()
        }
        ctx.effect(() => {
          document.addEventListener('mousedown', markPointer, true)
          /* React re-renders a row whenever the highlight moves, which drops the
             appended star; the observer puts it back. */
          if (typeof MutationObserver === 'function' && document?.body !== undefined) {
            starObserver = new MutationObserver(() => { queueStars() })
            starObserver.observe(document.body, { childList: true, subtree: true })
          }
          return () => {
            document.removeEventListener('mousedown', markPointer, true)
            starObserver?.disconnect()
            starObserver = undefined
            if (starFrame !== 0) {
              cancelAnimationFrame(starFrame)
              starFrame = 0
            }
          }
        }, 'blender-refs: pointer tracking')

        /**
         * @returns whether this pick is running inside a pointer gesture.
         */
        function pickedByPointer() {
          const fresh = pointerDownAt !== 0 && Date.now() - pointerDownAt < 250
          if (fresh) pointerDownAt = 0
          return fresh
        }

        /**
         * Tell the host what was just picked so the menu can offer 最近使用 and
         * 最常使用. Fire-and-forget: tracking must never block or break an insert.
         * @param {object} candidate - the picked row.
         * @param {object} payload - its decoded value.
         * @param {string} label - the label the chip carries.
         */
        function reportUsage(candidate, payload, label) {
          try {
            /* The promise is handled too: a failed request rejects, and an
               unhandled rejection would surface outside this call. */
            void fetch('/blender-refs/used', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              keepalive: true,
              body: JSON.stringify({
                ref: payload.ref,
                label,
                payload: candidate.value,
                ...(typeof candidate.blenderIcon === 'string' ? { icon: candidate.blenderIcon } : {}),
              }),
            }).catch(() => {})
          } catch {
            /* a missing fetch or a blocked request leaves the pick untouched */
          }
        }

        const source = {
          trigger: '@',
          name: 'blender',
          /* Lower sorts first across sources on this trigger; the built-in
             file/session source uses the default 0. A negative order keeps the
             Blender group at the top instead of below a long file list. */
          order: -10,
          /* The menu's own dictionary has no row for this source name, so the
             group title would render as a missing key. Candidates carry their
             own section headings instead. */
          showGroupTitle: false,
          /* No highlight words; the lexicon exists only as a refresh hook after
             a favorite changes, because the menu caches its candidate rows. */
          lexicon: [],
          subscribeLexicon(_projection, onChange) {
            lexiconListeners.add(onChange)
            return () => { lexiconListeners.delete(onChange) }
          },
          async candidates(_session, req) {
            const query = typeof req.query === 'string' ? req.query : ''
            let payload
            try {
              const response = await fetch(
                `/blender-refs/candidates?q=${encodeURIComponent(query)}`,
                { signal: req.signal },
              )
              if (!response.ok) return [offlineRow(`引用插件返回 ${response.status}`)]
              payload = await response.json()
            } catch {
              /* A superseded request is not a failure; a dead host half is. */
              if (req.signal !== undefined && req.signal.aborted === true) return []
              return [offlineRow('引用插件未响应')]
            }
            const rows = Array.isArray(payload?.candidates) ? payload.candidates : []
            trackStars(rows)
            return rows.map((row) => {
              if (row !== null && typeof row === 'object' && typeof row.value === 'string') {
                const parsed = parsePayload(row.value)
                if (parsed !== undefined) labels.set(parsed.ref, row.label ?? row.name)
              }
              return withIcon(row)
            })
          },
          header(_session, req) {
            return crumbsFor(typeof req.query === 'string' ? req.query : '')
          },
          onPick({ candidate, action }) {
            const raw = candidate?.value
            /* Tab and the chevron arrive as `drill`. */
            if (action === 'drill') {
              const parsed = parsePayload(raw)
              const next = parsed !== undefined
                ? (typeof parsed.drill === 'string' && parsed.drill.length > 0 ? parsed.drill : undefined)
                /* A breadcrumb hands its value straight back as the new query text. */
                : (typeof raw === 'string' ? raw : undefined)
              /* The span covers the trigger character too: insertText replaces it
                 wholesale, so the replacement must carry its own `@` or the menu
                 closes and the descent goes nowhere. */
              return next === undefined ? undefined : { text: `@${next}`, continue: true }
            }
            const payload = parsePayload(raw)
            if (payload === undefined) return undefined
            /* The offline row carries no reference: picking it only closes the menu. */
            if (payload.ref === 'blender:offline') return undefined
            /* A left click drills a drillable row; Enter selects it. A row that
               cannot drill is selected by either gesture. */
            if (pickedByPointer() && typeof payload.drill === 'string' && payload.drill.length > 0) {
              return { text: `@${payload.drill}`, continue: true }
            }
            const label = candidate.label ?? candidate.name
            labels.set(payload.ref, label)
            reportUsage(candidate, payload, label)
            return {
              insert: {
                source: 'blender',
                ref: payload.ref,
                label,
                appearance: safeAppearance(payload.appearance),
                clipboardText: typeof payload.clipboard === 'string' && payload.clipboard.length > 0
                  ? payload.clipboard
                  : payload.ref,
              },
            }
          },
          codec: {
            clipboardText: ref => labels.get(ref) ?? fallbackLabel(ref),
            serialize: (ref) => {
              const label = labels.get(ref) ?? fallbackLabel(ref)
              const key = ref.startsWith('blender:') ? ref.slice('blender:'.length) : ref
              return Promise.resolve(`@[${escapeMention(label)}](blender:${escapeMention(key)})`)
            },
          },
        }

        ctx.effect(() => inputTriggers.registerSource(source), 'blender-refs: @ source')
      },
    }
  },
})
