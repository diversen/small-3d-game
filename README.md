# Glødværk · Støberiet

Et 3D-spil i førsteperson. Nedkæmp otte maskiner i støberiets seks haller. Følg de gule gulvstriber fra den tredje hal ind i østfløjen.

De røde vagtdroner flyver højt eller lavt, og de blå spejderdroner dykker og skifter retning. I østfløjen møder du den gule rambuk og den lilla ovnvagt. Når rambukken blinker, så gå til siden. Ovnvagtens glødekugler kan du undvige eller søge dækning for bag de stablede kasser.

Bag ovnhallen viser røde lamper vej til pressehallen. Her står Slagteren, en tung robot med to armkanoner. Når den blinker, har den valgt sit mål. Træd til siden eller i dækning, og skyd tilbage mellem dens salver.

Slagterens originale [3D-model i GLB-format](models/slagteren.glb) kan åbnes i fx Blender.

Åbn [index.html](index.html) i en browser med WebGL, og klik på **Start spil**.

## Styring

- Gå frem og tilbage med **↑** og **↓**, og gå til siden med **←** og **→**. Du kan også bruge **WASD**.
- Bevæg musen eller stryg med én finger på touchpadden for at kigge og sigte op, ned og til siderne.
- Skyd med **venstreklik** eller **mellemrum**, og genlad med **R**.
- Sæt spillet på pause med **Esc**.

På en touchskærm bevæger du dig med styrefeltet til venstre. Træk i billedet for at sigte, og tryk på **Skyd** for at skyde.

## Udgivelse

Kør `node scripts/version-assets.mjs` før upload. Scriptet pakker også `models/slagteren.glb` til brug i browseren, så spillet kan åbnes fra disk. Det giver lokale scripts, stylesheets og billeder en version ud fra filens indhold. Upload det opdaterede `index.html` sammen med filerne. Servér HTML-siden med `Cache-Control: no-cache`, så browseren tjekker for en ny udgave ved næste besøg.
