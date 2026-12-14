// Crea una entrega local. Solo lee archivos del proyecto y guarda un ZIP nuevo.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
const root = path.dirname(fileURLToPath(import.meta.url))
const base = '4320c517977d6349a6a3fec4dcfcc111e9155db5'
const original = {
  ".gitattributes": "547f59603028195ff9f8a87d04c4651551e8bd0d68f075257dfd549cd846b25b",
  ".gitignore": "a9eddea6c969c42920b8f2c77db0434ddc01f103fd86a2a4acc47b293296c421",
  ".prettierrc": "41ec6c2ce3015a02c4a8be6a26ab4e19dd6ecc8285cab2cd254d3572584318e3",
  "Abrir-Taller.command": "306d94a4e8bfdff27dac46d3cb154bdf06e3235a89ca3ab4ca556b28202c3502",
  "README.md": "1c3da2318c2e3e25339436bd1b1403fc16f6cf3ead8cd797bc5e1c1adb4643a3",
  "backend/guardian/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "backend/guardian/index.ts": "5844f823a91853c4f2bb5f3eb58cfeccce6846d9d28f3a4b77cec80471cfcbb0",
  "backend/lambda.ts": "556cdc25064bf0f7d36a68284c8890c1e0edc9067d940f764fbab801d17b9f06",
  "backend/local.ts": "7626570160473833cb7ecd579a769b0f247b7d8ab421d6e0b40e2c072dc0c0dc",
  "backend/operations/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "backend/operations/index.ts": "b58def7f264b357d27f0e343aff0a43823ebe19e1f113216a4567705a1a1ce67",
  "backend/recovery/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "backend/recovery/index.ts": "cd16982f2f7b272bcff8348e325b80717f41360f24995f22630c969b0bb7f7f2",
  "backend/shared/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "backend/shared/dynamo.ts": "99cf43f1c18d5620359c49039c97a8fed9517bdd64304c58ce306d3d311a1eb2",
  "backend/shared/integrity.ts": "e0b263bea6ed6a39afd8bc7d0cbf0a89bab03abf1bc267686379129c48792f77",
  "backend/shared/model.ts": "60d1623fd342d1663c8763c40b73665c6afa6fe9ebde9b023ecba31be36bc22e",
  "backend/shared/sqlite.ts": "21bff5a9e8041bc27ea480763e3ec96cbaad2ebc2f9f31dc110e6789ea193bb7",
  "backend/shared/store.ts": "7494d45bcdd8ab7875c21d621d0efd475c05e47de0682892e92499be19694261",
  "docs/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "docs/Guion-Santa-en-la-nube-E01.pdf": "abe24be6ef2bc39725b3d3ae088c0bfdc76713895335d2f432de66fb7783b20d",
  "docs/arte.md": "bf0afd46e8fccdaa7b82cb13d39dbe2bdff94eb62356c5965c70650a8f3a17a6",
  "docs/atlas.jpg": "099e2d1304b60f99e8a4a3b98aac4055a01a5493d72cdfa58b9c793356b83ece",
  "docs/atlas.mp4": "506af1aa31174096d4ca6d1624eec684c2e346bec6412fe30d377a16f451a2e3",
  "docs/aws.md": "f96bb0bffe216c93341059cefd47023b61c5501364a5a5f2518e67d2cfe2dde6",
  "docs/ciudad.jpg": "e70c7a5b420b4d176f1cefd491a1ddcf8c26c4d465de23e969b86879c0dc9fa6",
  "docs/entrada.jpg": "5fc93dd6ea0753fa0a6791f237e1b515258f6a15f864e75b0a9dbae7aff1011f",
  "docs/guion.md": "d3650facae4cc1c4c93b50bd1d5ed776b9dfd7ecfe895f61f76d20508ebbc90f",
  "docs/taller.jpg": "3c4fb37e1ba635972bed6187137159fc76b20f60adef87575e0f050140a9afc3",
  "docs/ventisca.mp4": "e2db3083c37521c0c9f305aae7eafc72a2c704c14507ea96875798749534b7d8",
  "frontend/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "frontend/index.html": "ba38b246bc5d5d63f665427f8d30532666d558d1b6bb7c03d388fdd5a4dff1e2",
  "frontend/public/ciudades/14-3488-7229.pbf.gz": "f1f37c142dc803c1a5d99ee73d1cdd2c63ae685d6d2daeb5a674f2c24ae0a5ba",
  "frontend/public/ciudades/14-3488-7230.pbf.gz": "7eec88dbf1f47ff7d9ae0451b82950238370cf18ff8f83ae438a9337a7d8200b",
  "frontend/public/ciudades/14-3625-6981.pbf.gz": "7f22656dee63a4487ab593b6c0c978813ec2db25ef38dbdf1282a1ad8eee23aa",
  "frontend/public/ciudades/14-3626-6981.pbf.gz": "99ff6d947eb1711a926475b57f6ab76e5c39171a77abda0b40ba70726fc26126",
  "frontend/public/ciudades/14-3626-6982.pbf.gz": "73bc601f8ed3d344d9acab99d64fb709b71ca936061e63d71de7900cefc43993",
  "frontend/public/ciudades/14-3627-6982.pbf.gz": "948ac85aabd0ed21f767fdcd1f9f690ef5187f553a8599a1eae786509e563638",
  "frontend/public/ciudades/14-3680-7289.pbf.gz": "d0c8c63897fb5d66d113b3477d589791a4e49cd9535815a01af8d94ac85c49e4",
  "frontend/public/ciudades/14-3680-7290.pbf.gz": "79c2277f21f95a57b07cbb72d74631b8bfae7bfe6cfde45107b921332956148f",
  "frontend/public/ciudades/14-3722-7308.pbf.gz": "fe7656d2721c8c6a2c0e6e060d691a70a5461ffa55b7f8b1f1f523eacc753e78",
  "frontend/public/ciudades/14-3722-7309.pbf.gz": "49c74028ce5b857469760e7202708156e85234d547d037615c4abd58e8cb832c",
  "frontend/public/ciudades/14-4518-8235.pbf.gz": "fa238def43ff74b7d24e3ec072ed181505121170b8a5b1e4be85d1bdd98f8b86",
  "frontend/public/ciudades/14-4556-8291.pbf.gz": "e364fc0c9658d21d446b2d075b5e6120f720144964048d142c537a9b053365e8",
  "frontend/public/ciudades/14-4594-8562.pbf.gz": "2668ffcce30d8059fc5154d310809e235d30a2f0c316ea2c97f8d5d6e739d5d2",
  "frontend/public/ciudades/14-4595-8562.pbf.gz": "00ec28d85bd0e4efdf87a5e5c61e89437e53dc1653f1acf1f8300613e2dc5299",
  "frontend/public/ciudades/14-4596-8323.pbf.gz": "fe9d7392303d31a86c22f24038c97a6fce4a503055b308faf2c4a1f69129d68d",
  "frontend/public/ciudades/14-4596-8324.pbf.gz": "0c4de5cac04a9358eb9eda0c350543c6b2cc8ba748c2f36a4a86745c325fbc82",
  "frontend/public/ciudades/14-4618-8201.pbf.gz": "056720d5aa7ed54204b07cb3f907d89b238a81c475c3011be4c6b22a87be107e",
  "frontend/public/ciudades/14-4618-8202.pbf.gz": "d26fa8e1c707cb0958b5f2332b7831eb8a9de5825c60d4ae0fb51c930837e5e5",
  "frontend/public/ciudades/14-4619-8201.pbf.gz": "bf29adde1c7d3509471a28a6026d847567e8ec330866cac57971829a6bda619b",
  "frontend/public/ciudades/14-4619-8202.pbf.gz": "08668c1349572e5b4e9c64292d7edacfb9c5c563fb61a725717fe28877ae850c",
  "frontend/public/ciudades/14-4686-8743.pbf.gz": "90cc1a27db415c4ec9a674cf40b911df82bdc75411ef05592e42645ef1a10f7b",
  "frontend/public/ciudades/14-4686-8744.pbf.gz": "f29c8a7f213b576cdbe2ddec12910af695fb592cc0f3ac241b3545656341451e",
  "frontend/public/ciudades/14-4709-8035.pbf.gz": "83031a4e6f58319c9793520b9f7a28e8e25bac8c9c15a601bd558516acc91bdd",
  "frontend/public/ciudades/14-4752-7907.pbf.gz": "28c9ebbea7182db87810a03f9e7fc600bc3f4b853e446c4cce16b2d47c0424fe",
  "frontend/public/ciudades/14-4788-7689.pbf.gz": "06b15222c8ea092467a00a0ed71947c50d3c364eb8b4e38d0bf7d67b3ac8406a",
  "frontend/public/ciudades/14-4788-7690.pbf.gz": "a08aa150ac7fea76e4a665bb5dd17d4e4fd13e4bb9cd0da031beac8e9c2aaff6",
  "frontend/public/ciudades/14-4820-7982.pbf.gz": "6023d599026a2c216721afe07b4ccd99e933c9a84e836306ee5f36bbe7b8775d",
  "frontend/public/ciudades/14-4821-7982.pbf.gz": "9057db0b2387c55fd435bf9a8042cae52e751df011ff8a47056694e966dacc39",
  "frontend/public/ciudades/14-4867-9996.pbf.gz": "582982ee36dbf2d8671bcea1850c67ee495b24c5008e7d8b9b24b3d4d14a97c7",
  "frontend/public/ciudades/14-4867-9997.pbf.gz": "c5fa700a9f8792d0ad07e12ed27c5fe8d3b7ac764cf9fb2189393876fbf981cb",
  "frontend/public/ciudades/14-4916-8813.pbf.gz": "2c5cba5d890f7aab1eff2d3e27e069922a7bf914701124ae9090de00f9ba009b",
  "frontend/public/ciudades/14-4931-9786.pbf.gz": "eb0b090af6013c8001d8653fed83a425a0e9d7a2741ecbb9b6bd5bda5e9abbdb",
  "frontend/public/ciudades/14-4932-7703.pbf.gz": "4802c83459611b9b706c2c2a846ec1b833ea64f064d5cebbdf11beb2742d532b",
  "frontend/public/ciudades/14-4932-7704.pbf.gz": "e09e8c3ac98cf3c7a93e6068c367a611430f14b83640d5a3bd5a1ab3e1cd1cf0",
  "frontend/public/ciudades/14-4932-9786.pbf.gz": "d8705a488ce537594ce2a6c4602fb8e5554b65b7442f4f26b04c98f8a925e7a0",
  "frontend/public/ciudades/14-4933-7704.pbf.gz": "5924996200fb9fbf4e5c46511cd0908a6033ff137660dbdfe2d6a0d4ca37e2a6",
  "frontend/public/ciudades/14-4936-8948.pbf.gz": "044324ae088504862b74eb56c88cc98f6cc9074aa33f3f4f1cc8a041b3bad8c0",
  "frontend/public/ciudades/14-4936-8949.pbf.gz": "801b88b39a3a97f23bac5207df839df7d2c32d72a942f78ae8c27e4e610ac620",
  "frontend/public/ciudades/14-4976-9808.pbf.gz": "b82456e9e3029edd9306f48109135e684e3f15a444250aff0ed324f950b2bf1d",
  "frontend/public/ciudades/14-5035-7731.pbf.gz": "bc982cb2ee5004e40c69627cd9d4e27fd33fe68f28030197031f70e049b3cbb0",
  "frontend/public/ciudades/14-5058-9778.pbf.gz": "7a7e7879dccdc3fd6cafe75f11f34d4651c5387d0db81876b6753fbd59d4f9c7",
  "frontend/public/ciudades/14-5090-8953.pbf.gz": "bf1b35d521a56ccd77d45cf14083dfb57602cf136d8ca8fb9ad7a59c1e348914",
  "frontend/public/ciudades/14-5091-8953.pbf.gz": "533ccd1fb8804954df1d26f52cba0e368d5f74841c70dd67df772d7359f1186c",
  "frontend/public/ciudades/14-5146-7710.pbf.gz": "118021d462c284a1f268719dadd71e2f1d2905e588099e4cecd9a40456411e48",
  "frontend/public/ciudades/14-5146-7711.pbf.gz": "2b4d32260e0d45fe48d7c5b48298cd6df1beb8dfcbf1ad8eb498681a2c344e67",
  "frontend/public/ciudades/14-5180-8995.pbf.gz": "d919ca3ca423c7fe74243a7f143c3a2c05440a684a9a78656d67337bf17a3839",
  "frontend/public/ciudades/14-5181-8995.pbf.gz": "790f5f82515237cdad89ee1415b511f0754888478f19b4ffc25cdc2d8b1dbb49",
  "frontend/public/ciudades/14-5270-9698.pbf.gz": "034d9fa04042f8dce6d1d19ee066cb54cc883ea631a0b01b9dc822a331484a5c",
  "frontend/public/ciudades/14-5270-9699.pbf.gz": "2968983825d8f02cd2c138ac07e3bd2f407acc5cb16f6c417805cf0ffd4b4dcb",
  "frontend/public/ciudades/14-5316-9014.pbf.gz": "3aed703cb8c4bee2678ed7ae51c2f55f95c000b5f3c67b91ff4d44847d494f70",
  "frontend/public/ciudades/14-5432-9781.pbf.gz": "99f728077390eb7411bfc21516e6db85444a699546f4596824dfb43ec82239e3",
  "frontend/public/ciudades/14-5534-9872.pbf.gz": "e816bfcd4fc427b434ab8d0308000f60f88b67d818a2dbdcd0b928decf54a585",
  "frontend/public/ciudades/14-5535-9872.pbf.gz": "bc0f745c44c2460264398a21856962c489f2aa07d0709754c8fb91e3d1d30807",
  "frontend/public/ciudades/14-5535-9873.pbf.gz": "4f005f23ad0dd8bec9074bb6b82fe2a67217b55863772f6aec1d6ece215b02ce",
  "frontend/public/ciudades/14-5553-9697.pbf.gz": "7191496dec8684a096c9e3de2e50bcec94393311ccbd05888ab92152d4b372fc",
  "frontend/public/ciudades/14-5554-9697.pbf.gz": "d418f3b8376123af5b030c82183e3ca1a1c3e07c6b260747d1ef468e707cefe3",
  "frontend/public/ciudades/14-5634-9888.pbf.gz": "1386d6b048812cb6ed309d9098cd76ea64fd9433076ef26579ac72c4f664777f",
  "frontend/public/ciudades/14-5634-9889.pbf.gz": "5e50520ef127585738cd46dbb4f18b414e25f3c48885deac4a55fcd280dccb89",
  "frontend/public/ciudades/14-5635-9888.pbf.gz": "d8bb64307ef4bbb6432a835047dcefd240c0e56c9586fed45def0e5cff6f4f34",
  "frontend/public/ciudades/14-5691-9891.pbf.gz": "4b684f6c5aed24d84b0606b6badaf8cfa118777083787128b3770abf032b1d0e",
  "frontend/public/ciudades/14-6010-8918.pbf.gz": "9d884b58facbe94ff56432064e38ef2d68fa586eda5cefe5c55b549e1acdaf17",
  "frontend/public/ciudades/14-6010-8919.pbf.gz": "6a8fedcab5f60a8e935fd236482edd9777e24ff2a74cf38f91291437d7d7bf31",
  "frontend/public/ciudades/14-6010-8920.pbf.gz": "41fad08356ab4adee170d7049697ccf57f801d92e7c1048ffd7ad23406f72175",
  "frontend/public/ciudades/14-6011-8919.pbf.gz": "874ac8ba4d75efa6bc4fbad73bf7095221c388e2cfdafa8dc8e1830b25c0dc67",
  "frontend/public/ciudades/14-6069-9295.pbf.gz": "6a0573a3a14a476e28260958d7e1addaafa1f81b606669057650320697ddb303",
  "frontend/public/ciudades/14-6226-9263.pbf.gz": "1ed605c6759748f6d5727e0cda975fa4beeada9eb9efa9c09d54e15e5a182a68",
  "frontend/public/ciudades/14-6439-8787.pbf.gz": "f960b417e0abad7827efca098c3b7a6b71c80bd155a7de2cd9870b4dfc1859be",
  "frontend/public/ciudades/14-7919-6355.pbf.gz": "376a39d27e948157be7cb7a771d6fc6e13f2659e61d42cbd8ff57f3cf6a72694",
  "frontend/public/ciudades/14-7920-6355.pbf.gz": "22b2f23e0885c0ab53a1c64f7c252e7e7b760c3511df8b5cf89ed3562d3d4af9",
  "frontend/public/ciudades/14-8023-6177.pbf.gz": "8e753956dfae55d98cb9afaf5b56e9e0e62eb862e953cfd4162a88328b55837d",
  "frontend/public/ciudades/14-8174-6233.pbf.gz": "08e2873bfd4660f87511e6cfbd75d2b9f72cbf0c5c6457fe55411f28a0ac304f",
  "frontend/public/ciudades/14-8174-6234.pbf.gz": "a34fd141ec6135e2917fca01e468326d63086cca24d8115ea5e34368a7e6e818",
  "frontend/public/ciudades/14-8257-5982.pbf.gz": "25e148a931b1bb93cb1724d45d2ef3cfa2802f5eb9e70397eb82dc3f74f0442c",
  "frontend/public/ciudades/14-8258-5982.pbf.gz": "489b41c0bea08004bd719601b425a28629cb9858a06c2941b58e20540e4a1038",
  "frontend/public/ciudades/14-8290-6118.pbf.gz": "1a63d0504e482bd1d838a77137888927a126d202ab0cb8906c93475c7ef5fdb0",
  "frontend/public/ciudades/14-8290-6119.pbf.gz": "b3427bab1b2e8dcae796a294ec4596d10ef9a9c53d38f9f0a6240988ff02fb28",
  "frontend/public/ciudades/14-8291-6119.pbf.gz": "fe477cdab42a122a05ba2271a700273aa8460485990a93ce1092eeff9db80d41",
  "frontend/public/ciudades/14-8298-5636.pbf.gz": "aed63225756ba078a7a5378a0bbd16c9e5940520b02454d93646f2039356545a",
  "frontend/public/ciudades/14-8298-5637.pbf.gz": "b3301f5dd430a037a4b401db321ab3762ecd6c0891ea44e68ec6f3ec8988f5b3",
  "frontend/public/ciudades/14-8299-5636.pbf.gz": "b20e977e9faa19da9db05af27af242bb61cab016a723231d0fcab6704275dc1d",
  "frontend/public/ciudades/14-8412-5844.pbf.gz": "0969fcf6b5201787ac532f94a09d809632a9ecf44d63af9341ad74e87ba2f602",
  "frontend/public/ciudades/14-8412-5845.pbf.gz": "7409e1962a422bdd749ef9c0e292cca44500d597a8ce5763c875e3a85e60fcce",
  "frontend/public/ciudades/14-8436-6001.pbf.gz": "65351d0ba8af0dd70fb38050b0dde9de50a7fb4814b13b359ca7374b11f49633",
  "frontend/public/ciudades/14-8436-6002.pbf.gz": "adcfd23db2b608ce1e2a5a0c6ea52b2b9608a6b202980c0cedcab2f912ddb9f5",
  "frontend/public/ciudades/14-8437-6001.pbf.gz": "5ddc502eb21b9faf1eb797521f0fe35636378fe9d1e274e11fb3911cfcaf2f69",
  "frontend/public/destello.svg": "4a2592dcc59ae59580bed86fa28e247c1001fa18900747d39d3a055e610ff96e",
  "frontend/public/emblemas.webp": "5c181bd417b5dcfa722389d2e26a6d0941e197ff2a3a02f67cf02cd5f423e0b9",
  "frontend/public/entrada.mp4": "d6a4e90f0f01bb8ac06fa0f2d7ee5eec758fb45f75ff0cdbbe0c1601463e214e",
  "frontend/public/estrella.svg": "18b1bcbabc0462877bfd9c8103da3bd24fed87e7a6ace567ddb2903932aa5082",
  "frontend/public/facultad-ucsg.webp": "ac2ec555032fc07feadaaf7d6c6f0eba74bbd2888222164004f8479b37e01121",
  "frontend/public/interior.webp": "0813e7d43d985ce150ad1e520aa99d99be9b6217bb2a0035be5b33fdd89026be",
  "frontend/public/jo-jo-jo.mp3": "ef9ef601cfd5de7a9b95e0d45728cc29b267849d15208f0d2f5b68e6765fc117",
  "frontend/public/noche.webp": "4b6973440402598663cc72878edc4324268e55fca74f8226157f2c3ddf980c04",
  "frontend/public/salas.webp": "6087442ecb240644a72ae859b65da4712b56d76f687a9873e1a78af041582628",
  "frontend/public/taller.webp": "018dce1b164ce445057b62bce7b4db74d8455f7a7f2cc0cb0540b5705ca99e49",
  "frontend/src/Music.tsx": "3c0e559843bcb38c899ad6d73c1ff91cecf4ba736a0cc7f343eec1505165dc56",
  "frontend/src/SnowPassage.tsx": "0a58b0b4dc46b5c4ab799e3cc6e7897d855c8295c0fd752f4abc6a4606fe12c2",
  "frontend/src/Welcome.tsx": "fbffcc381c78a27718e14f69386afa4fc4e858b77fb99764cea19f6c497ae789",
  "frontend/src/api.ts": "7b55054fb5c55d87281f873023766a1b1c3eb245658305980af49805152aa5a6",
  "frontend/src/atlas/Atlas.tsx": "b9621ec3a835d396267640164871e3707c9d225fc684556e2bb495e9e8686cd2",
  "frontend/src/atlas/Christmas.tsx": "486ee555e3a987c590bb1a10f63d2d895b84d907524a575124bcf4d6d3acf882",
  "frontend/src/atlas/City.tsx": "85eb2c18c18b2652592cee4832c108e5a3784cbb21313d0af6a7efca187166fc",
  "frontend/src/atlas/atlas.css": "663210d79fcc73eef20069f4d6da33cb8d16bc28fa52b525f604fb665fa18ef7",
  "frontend/src/atlas/city.css": "52bb3758748e5032038f3280e4fd497778a92a4a24874cfde009d0c6767cbd7b",
  "frontend/src/atlas/diorama.ts": "bfbea69da06b6bd4da939d3661fa4cb72f63eee81d233574eb6e5fbc90f64849",
  "frontend/src/atlas/earth.webp": "a27c62d53189562dca84fcdee7e79a7e5440c95db862064793a119de1670f186",
  "frontend/src/atlas/engine.ts": "d56908f76c5ded504c53be307f009a03db6c013386c7c143bcd8171e48da0198",
  "frontend/src/atlas/geo.ts": "ffd7742986421fb91b7c637db2976d3dbcf646d9eb3e0f23a292a20a7bcc1917",
  "frontend/src/atlas/localTiles.json": "36bab059b87e428e5d64c3d28aa65be7bf71c39fd3f521b3a5aabf5c7a5d1e59",
  "frontend/src/atlas/nations.webp": "806bb3feab9d25feed10017e5cdb3f104da94a72207f8dad62bc4e81062b3424",
  "frontend/src/atlas/outlines.json": "20eb8f5686b91d2436ab6b5e2c5e94fee19f3eb069a4907b1ccdcb74f64d5473",
  "frontend/src/atlas/places.json": "510bf0250dcab5d63a48d613999437f30026b68d936261cf51353c9a2ae15c26",
  "frontend/src/atlas/routes.ts": "01892458443c905a268cf5b000f4ffd0193c2b7c71c3c3d1c7b04e5f3b532728",
  "frontend/src/atlas/sky.ts": "fc37453f138960192805027525c37056f47778ae734a79779d12781c0fd3ee1a",
  "frontend/src/atlas/sphere.ts": "7ca07f966cb5d780c0af4979d41a6594f20dce85b4a7b8578a5f82bcc5fb7cd9",
  "frontend/src/atlas/stops.json": "5665e15bb37db8e75dac8dd7fcbb60ae1fdb598c7a7fac54e0b7776989be43ba",
  "frontend/src/atlas/streets.ts": "1e9b3d5371430869995d1d15927ed7b9ce87ed7b55f84038e5db05cb0a315879",
  "frontend/src/format.ts": "75894f009bcf230a8a57ec4ac53e48f3faf7aa7b7523530ee176d1dd18102b11",
  "frontend/src/main.tsx": "d64ff265b77f3fc94b186b3e9798059a68045a1f8b7d6f032b017a6be20342ca",
  "frontend/src/panels.tsx": "afa905ac4f3f7f1ecf508c54b19bf44ea385a3f32296d52a7c277d33dee65767",
  "frontend/src/passage.css": "e0e718c725e12dc556d46887a14922a0f133462e982ef8b801acf8275503361b",
  "frontend/src/sound.css": "4a75e89fc1ebb6d09e91d5a48636d25d0a33b49b13940e74c8969aa0e7a59e4e",
  "frontend/src/sound.ts": "6400cfcd6556ce50955e9f7c71e91bce1888765339c554705dc727ed9e28b279",
  "frontend/src/style.css": "619e4601998bd1012090f9c73afc0fc21d86e4f9ed68cf1c6a0b3addd15a4f34",
  "frontend/src/ui.tsx": "bd12bac472f3d6914ef38fd8eec83fad3284078ec5727204ae77957800d7b915",
  "frontend/src/welcome.css": "20cf0bc812578d352ff65eef3e5fd85d30534e6ee25cfe94879f838a9a88c536",
  "frontend/src/workshop.css": "e8776a1d353bb54b8c7b7d6f42a20cb74096960ca941e0526a9ea1e447cccb91",
  "frontend/vite.config.ts": "9011e325bdc0dfc338bd631e94fd5c441f677a6adfe3803381bd1b034d9ba00a",
  "infrastructure/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "infrastructure/taller.yaml": "a793d7bc9648eb711e80ae18fa5815556b44fa2a2d24fa3143ca78d5a5423595",
  "package-lock.json": "748cd3d9a50bde082ee1a9a1c8a4042c18701caf9c3ea2153dbf3b009f1c0181",
  "package.json": "29d755179ab339957ad622d5f2905f5c09a59333acfa45b363534ba51e0dcbd8",
  "playwright.config.ts": "abd2ead0c10a4823143b6632bbdac8f4b52294359e98f9f72a92b27538c8c0d7",
  "scripts/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "scripts/atlas/LICENSE-world-atlas": "8048290dfdb6e83fbed17e8985c8cfc4ce9da9b842642f3d3e497280790cfa31",
  "scripts/atlas/make.mjs": "fcc517dbe737725049acb7c012355c6a5734ce7e5b943d2465f0af9ae76b4857",
  "scripts/atlas/package-lock.json": "8017d2482618049009bcd966c685d28c64696eabb423d32c2756d7ccddaee6d7",
  "scripts/atlas/package.json": "6be75173af7cedbb09bc6638d04a9c4392bd1d5f47ade8676af2640bbc86e367",
  "scripts/atlas/places.json": "fcfd20b3424b951b53e3492d541fd08905e86c959c0e57c3598a5b6f0dde2cfb",
  "scripts/data.ts": "960b1cc336d1a7844d7249cbc74db9dfcf26b531d8b0a9923cc44d96dc6197b2",
  "scripts/entrada.mjs": "33da0d4e2e97dff8659a9bac2330584643406b481e4dfb223b42ea70d0fd28e3",
  "scripts/seed.ts": "882b825da48484ed76fd704a242ed55b8b49a3ff8a36519d9ab38f52aaaaf7cc",
  "tests/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "tests/atlas.spec.ts": "9229c7f2061476b80ac19ea753b9af0f6d621a6203090a8a72dcb222b6131d3e",
  "tests/atlas.test.ts": "9c85601831fa6ac7a4cdd52d6feeb60e2fa94c64f9a7b2c1a3003b08f6b2598a",
  "tests/guardian.test.ts": "085c5a2259e8eb2c47701e2802ce23158565b7cc6a5d843aa79ba999e0d07563",
  "tests/taller.spec.ts": "6b52c122aa4cfcce50d166ebbbbc1f4502d0f6ef14dcd692d569b03d1dc7fab9",
  "tsconfig.json": "e43f532bde0cadf037edb8ac23dc43c2f9108269d6aa444bb1c18c76cd068103"
}
const author = process.argv.slice(2).join(' ').trim().normalize('NFC')
const slug = author.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,40)
function stop(s) { console.error(s); process.exit(1) }
if (!slug || !/[\p{L}\p{N}]/u.test(slug)) stop('Escribe tu nombre o alias. Ejemplo: node entregar.mjs Ana')
const {zipSync, strToU8} = await import('fflate').catch(()=>stop('Ejecuta npm ci en esta carpeta y vuelve a intentarlo.'))
const files = Object.create(null)
const present = new Set()
const edits = [], added = [], removed = [], excluded = []
const ignore = new Set(['node_modules','dist','build','out','coverage','test-results','playwright-report','__macosx','thumbs.db','entregar.mjs','empieza-aqui.txt'])
const sensitive = /(?:^|[_.-])(?:secrets?|credenciales|credentials?|passwords?|id_rsa|tokens?|private[-_]?key)(?:[_.-]|$)|\.(?:csv|tsv|xlsx?|sqlite.*|db|sql|env|key|p12|pfx|pem|log|zip|tar|gz|rar|7z|bak|tmp|patch|diff|tgz)$/i
const detect = /(?:github_pat_|gh[pousr]_)[\w]{26,}|(?:AKIA|ASIA)[A-Z0-9]{16}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|(?:password|secret|token|api_key)\s*[:=]\s*["'][a-zA-Z0-9+=/_.-]{9,}|id_solicitud,nombre,apellido,edad/i
function scan(dir='') {
  for (const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})) {
    const name=e.name, rel=dir ? dir+'/'+name : name, known=Object.hasOwn(original,rel)
    if (ignore.has(name.toLowerCase()) || name.startsWith('Cambios-') && name.endsWith('.zip')) continue
    if (e.isSymbolicLink() || /[\\\x00-\x1f]/.test(name)) { excluded.push(rel);continue }
    if (name.startsWith('.') && !known) continue
    if (e.isDirectory()) { scan(rel); continue }
    if (!e.isFile()) continue
    if (known) present.add(rel)
    if (!known && sensitive.test(name) && !name.endsWith('.pbf.gz')) {excluded.push(rel);continue}
    const data=fs.readFileSync(path.join(root,rel))
    if (known && createHash('sha256').update(data).digest('hex')===original[rel]) continue
    if (detect.test(data.toString('latin1'))) stop('Posible dato privado en '+rel+'. Revísalo antes de preparar la entrega.')
    files['archivos/'+rel]=data
    ;(known ? edits : added).push(rel)
  }
}
scan()
for (const rel of Object.keys(original)) {
  if (present.has(rel)) continue
  if (fs.existsSync(path.join(root,rel))) stop('Comprueba el archivo que cambió de tipo: '+rel)
  if (path.basename(rel)==='.gitkeep') continue
  removed.push(rel)
}
if (excluded.length) console.log('Archivos omitidos por seguridad:\n'+excluded.join('\n'))
if (!added.length && !edits.length && !removed.length) {console.log('Sin cambios para enviar.');process.exit(0)}
const report={autor:author,base,modificados:edits,nuevos:added,eliminados:removed}
console.log(JSON.stringify(report,null,2))
files['CAMBIOS.json']=strToU8(JSON.stringify(report,null,2)+'\n')
const dest='Cambios-'+slug+'-'+base.slice(0,7)+'-'+Date.now()+'.zip'
fs.writeFileSync(path.join(root,dest),zipSync(files,{level:6}),{flag:'wx'})
console.log('\nListo. Revisa el contenido antes de compartir '+dest+'\nIncluye un breve mensaje con lo que hiciste, cómo probarlo y cualquier problema pendiente. El archivo no se ha enviado automáticamente.')
