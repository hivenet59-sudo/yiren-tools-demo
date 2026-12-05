/* 离线授权：只嵌入授权码哈希，公网无法据哈希生成有效码 */
const LICENSE = (() => {
  // BEGIN LICENSE HASHES
  const HASHES = {
    "COOL": [
      "ce019a36673cb129fe59abdb9970b0d6045b9a58c59b08eaaf4183e7c0ecc090",
      "a746a889c88fadd1eab3051bb424a3c0c462e96dc1da55028ecaf7068579a6eb",
      "e783052f8ed0e36246e15796be253d4effcdbd2a504ee5e3e05c69fdb2d96280",
      "5056635939fe849777642f5f692e94e7005d2eb0a418610525a6ae4b2d7cd312",
      "3b01ab1ff90e00df6d1e07c1743f287a79633978dd90f7c5b2ca2213c648fdc0",
      "9ad4bb3003cb4bf6ed3a5b9861528055f706bffa857bbf4f6a95f188a8ce45b9",
      "37c02c5fb989a9f3a22d3e6ea43bdad090a94707ab1e57fa0b619a8f0861f279",
      "cb64e906504aa37eb85963f744e2aafbb916711c3008d5d11168f99331c55571",
      "064b0e8f6129288aa1e7491635d06c6fd49418c2b9c7ba2d08f99ed7b67d8078",
      "fdcc7d2103323f4ec60a32e46e7ec67c48289cb2aee4f21d761acaeff0a522ae"
    ],
    "RESUME": [
      "01b1b71ff6820a5989ae81f52fc31538a749e5fb9d8b57fc43ea212d7fff12f8",
      "59aec5d58a705da6a0a9a5d6d5436432a28a96643153c097a1c4228ccd6e4c26",
      "fe1ee05a05757cbccd73c863c5034fd0c827f2e81179a7a3c7bce1a1dd80c1a6",
      "643244f7075219467f7b045ff7142fadd78c49a6ab32b259d76a401547716600",
      "760e7304853e26f8c368a5e70a3a023b5d2d00801e640947219ecd2c1da43a23",
      "9e75eb5b4e576fff9d4b92701b7dad939cc265412c0da4171468606182ea4a7f",
      "13cba09a69093bbb1b3b2f366140624cd0b676e3c5ef32779bed172b8ca5546a",
      "127c550271f0fd0d02b4558003785ed801ff4de1a348f9da8b11d9bc8d0ea434",
      "01422bf6de6e602d29253bf61bbc2749e07bef586706ba8b785044f3d5327ec6",
      "946c098e625a059ebf331b474e0611065bebc0fe86b1ec319a4ce6a992125236"
    ],
    "SLEEP": [
      "f0744a5e84cfde87f6bc2f3914896f3051d71775c8380e0869e4c7645ed69538",
      "e128943abce143c870a6fa073a9006dffcb302ee4e1dca167d10579bbf69797b",
      "4a28e8485447b1eb615f9471194fbd17ebfd5aa53286817eb8239151da1c11b9",
      "1816424c1deebf7efb91be950f33fc2a140d4109e8e3a13c958080ad28ee16ab",
      "d068575d0cdd574473f5fc5ad36caa9a8bd2aa58c06d1829739aaefd8c510e33",
      "b3f8ecf4cc98dac229a53416c1b01e19c44c9d77f83ff2686e309f16755e7a91",
      "6c77246012ca743a1b6ff0f2f8f1e687f0203281b3f5884efab2e2c197d314e6",
      "92b35705bb418fad211dcd90b76127667f8a0ec78001643b1c7331e7864c6ba6",
      "a33d10a35ecb494e40cbad9b6f2cec3ee9bd66246e5dd712a01b37357f06d35c",
      "938ac608c6722278a7ab0fdba924de7e4e010da5e7d68d2cde123932b1d3f9ad"
    ],
    "RITUAL": [
      "95affa52eb0be61a883ea5bd91818e9fc379b7422b80e5644c7158ae869a9825",
      "f46d29da599a77d2453aa8b9b9b27e736fbb51cbce26e7b8bb8eb2d6df2df033",
      "c551a946a2d25bde1317213744c6fd8dce956af7f04549594733224bb84df847",
      "a2394b43866514dfdb5229c08e15b5f2e1b051fb2040fa8bbfbe5f9c3fb8ff48",
      "ffae81cb3f8b3701c9948ed5dd26574bbb8d74d7d06da635b5a7aa3b90de0166",
      "d8ee25a562780224639128984e64690a5c9b86c25ee8381d4227e147f6e75518",
      "d48fa6cd534bbcd4be0292b8cf4ae20842859bb8aeb02a0d26881e780570e923",
      "61143cb1ebeaf60ffc7b547379385c4a620f3957bde4d6aca22b4e436841cdaa",
      "6a7bf17857039ad98a11fc43f00ed42eb117c60bbbee4612a2bb3344eca7a640",
      "7f8bf18b1bd1fec7dcbde962196f4d2158be671864974de79d13b4dac98e02c7"
    ],
    "UNSTICK": [
      "4d58ac36d8abbcbd392fd496384c8147a82f27bc5fef93921dfc76a5f6dd24d1",
      "3e55ff60dc90c1978c8bb38a23e3dacaa4709bc16416fa3cfa09cbe10cdccb29",
      "89d41b0e6a1c4499c3d2d69de707bf648b5ac44d055ae8ff45acd05726923383",
      "c9468ed7b0340a040103a9aa3c2dcbac0056978c98f79f3c833cb9f22b5b5fe1",
      "2b1aa9fc536b935985d7079a9c3da6d84c16803e6707ca72f977261fe7c82002",
      "5d87f66a7d31742c0770b103a1e7f40c4d91d733aea219d53338b3594cde6b4b",
      "73e59cd7da6e11340e3e8315fd8e9a02e6a9dc8297280acd95563f5d8b1c126a",
      "14d6213e78510b70c390215c58bf76b69e469973af54c8c251b101c956363a55",
      "b41abb145ffd035f5239ec4f66e438fa26000c1653d5937ddad71ccec89361cf",
      "723121c30039438f09f8260f0a421178f5eae658f41ed8471fe18164e8826835"
    ],
    "FOOD": [
      "22f982e2fa90955fc79941ede99881a149f7a5de1e230ee8437a9574fb08bae1",
      "9f2060c42fa9a92f47abbcd2dd009a706040d38af0ffe4f1df7c482e51a7ed5c",
      "fb7125ad84281540fac5f69c538acc6274e5fdecd75507b830c5e49d3a31e7f5",
      "2bcf7192303aef1b62bd64f4f60b554b65cff2b80e94957d7c73ce22dcaaa2d8",
      "38f3f2b6fd7edf84c6bdf5b38b52c7f7cb8565671df9733e08d1d31400f1c994",
      "098ee16caa8fdb1eee3b2418b34aba47e7bb99a0c00f06302e9453a96743c4ea",
      "052aa63ac440c0267d97497df70e6c6719cf1d398adb97b8f7732b0719c53caf",
      "06d47d2200160d28120467ceda77c008790d27f965b8390828f1fc86a6633ccd",
      "a30da4586b382e517b08ade5a3bb532da7b6c8d99d08af1b95d86094879a73fc",
      "ad57a54b67b89e992ad53b016b745caed3b90c45fa38f9bbb3d525b252136db9"
    ],
    "ICE": [
      "5b132defdc8948b62a5bd16c531ad9b0393c47044da2e234510afc6a0a9adf94",
      "4abd74337ea163ae067a6f2a9bdb77a400fa39812c78fd90163114c4f52ac400",
      "191a4edfab16297a6ad49271a67412fdb8daa2a2a7f069971426781401467bdb",
      "5dc4d7674617c16d1ca64feda4f9efca0b3007e8213d0c95e31a2071537df842",
      "6a14d65558bdff06611eb6b630af577e7536ff3786397cbf7b6ad072c61d4c1d",
      "e62c20e3359e293ae08e4cd6d569c97e89487432e74acf86314ca84edc8ec3cf",
      "5d0ccfa816f28dfe7691883b3abb31e501b091f19e350d9f114b820db8dad958",
      "aa2b4ba3f015e208ae9e6ff9795eabb3e1575c532c5d44138a24a063f99b98ac",
      "06f9c3b3c71f911bbbe8b4e12789b85cf8a18ee75e176b68f1ae1223e89c9c88",
      "21a5331892deeb86216dccbdf5e1935f84a513a7e3dac3279fd034b4b275cb26"
    ],
    "BOSS": [
      "caeb4ef135d0cb52a86eeb7c3bf0686772ed0a94d6dad7b69df99a9886cf750f",
      "a26aeaa056e753a819f27bdf7062cb22764c591fe27d88425a1124d467378644",
      "0c39c8ac0e6ebae0b5fbe3c82a8e33146f8560e535dba5a1c77b0440ecbeb8ce",
      "6359ec2c5b9997474b74278cf611ce6b275cb51f6c0229fb89eac4cb646ee35a",
      "f638b39dc08977d369061303143b2a6844b76f48234365444afd240fbc722d98",
      "b5d59107589c850ab3853cb60d9cfc7fe0364081b5b15bd3489063567bec9c4c",
      "0ce7f541cea4aee300cb83e63bd82b9d5f35ed88ca8ca7a14802d7f65afeea24",
      "c04166fb241d4cbc342b1e24c7a8b8db8e191b0d14f2acaeacb82b641633d3d6",
      "9a8b7000daa76442e5583eb6e0419ed7a5bb08600ced017f20478a2d7a47a4e9",
      "fc4f7f0e9f32be99dd32c4720a73a9bde2309f6db9437783eec3fc89232c1c3c"
    ],
    "LIGHT": [
      "701411f9746322d8353cba287de572c3be4b23d59e394bfc851bf4fdb837aeb0",
      "12e7fbc600e7f0aa1897f9f17ac423a0525e25fa0888caf1f63593469bb741ab",
      "97bf719bfeb8561ea2dcae184ed02ca35223c9e8b5f18b2bf8f3a75e43196e4c",
      "4a525e11c438ac87361279b0d77048922d52271bed39905b3d0c7382b7e2d6fb",
      "5bf72ede8f1fd9ec44bec3b020482ff36eb6cb87270107baa394b680cca456ff",
      "242e2989a3540b48fc21551b091479e05ac50debf0b797ccf2ffd33be0609837",
      "006f29bdbdbf543b84aee6b3a84a7150f611d3b6f4d90879efff7b32f3f77f41",
      "c107b4c055a90b0524d342e356f8d8d6a548c44994430f61f4d4015ff9696a6a",
      "58106ac5f110163c1bdf33c707866c57be2ec15fc42d258c4cbb7bb612fb6524",
      "d89f4ff978010c506c69259c5e8a31d61cf77fa37e3645f1f065c706f3d40a24"
    ],
    "ELDER": [
      "c1d39ff1fc471aae3c9602456746be43dafa82666b4029cb2cfd92b8d10099e4",
      "2a967dcca846f5942215ad697b7d78ce4048ecad52624416b8ee567c901bad47",
      "0f3bac0de18327eabfb7d2aee268b14e07fe3606a177e6f6ca8a8ddad0d03627",
      "76fd9206f91c56b02bb24b20fc0faecee0e13102945e1e2c048696a58be7f33a",
      "851e4217ee733f6f0175cdcd4454fdfa2ab6992177f45a053869f1f9bb1e635b",
      "19ef605036014c66acddfc740fbb84ec8f79fbc43e3131ba9c116ab7acecbc66",
      "add42afdf2b45a4073b7e2e1a88fafbcdf5895047a25823bf4052730fb8cbd38",
      "fb05e443fa4b64f6d84c0998ff8d60e7d8d738cbb3050088ed6fb18ae9a6b34a",
      "96829fef6de43ea52a8865c3403ed1b9c2a14f9d8aee598f8f5dbdb23cf5acac",
      "74b647cfa6948bfe736c63d1f35a80470bf09d3ffa9ed2d077ae95319305a78d"
    ],
    "IDPHOTO": [
      "e5e2370a60f740f3a4642ebe3d64854c04025b3dc671507e5f8749adee5918a9",
      "637302ae7ec4489b0044d101a05d5fa15aebdfe6239a338389ec061aba51754a",
      "9b20bf94f957bdbf5d81d6d9c90dbae9300ba8aeb5935d80f2441e9e9edb418a",
      "a9ed5550575770a13393c98010ef1c63737121d6302b4498b18b6ecc3fc2b8f0",
      "1f665bfcbb65963079d724adf9c8922c54552016aa5bca4d32a4cbb795fdeb60",
      "d517356433fe096ee8c4d6c9f758e4cb34228bf909f1c058162708cdb8a2450f",
      "f8a3a4878afeef7ade60d273f6e4602b6bb90dc0586bd15b5a8c571ba1c362c2",
      "b9cb55ad93434ff959fdf39043617397a6ea9de1ca52836c9260183db7535416",
      "697cc05b208cf92e3a367e93b0f0220a143b0cb045ab2411bcd9faff7d2be0df",
      "088dd14d5f5f4141c27346934e2039493658e925b2cc66ab40e22c1cc38e2c82"
    ],
    "PET": [
      "b01786e2ef7be2259e6da52bfacd837317a9047fd895ceb8495f2446e6bc7de9",
      "f96de9f1bd25a380b8c260a90ed7e04296ae189d8200100a046e3fcd006e3072",
      "1d705bee8a189eb4dbf17a928d99118d304a5cdbb821d266784e657c3d343fa3",
      "3c39421f7b7ed809bb813385233cf1416c975445b5db9a9ab79ccea511ef370d",
      "2f4ce47cb9d52d1a31990ae165ed17e8442b68804e9943c58917e4456478cee5",
      "7ef3a1a4d3315c4f3405e5140da84168a55675d0a58434f137315fff06ed4586",
      "c440242e95869aa9c72b90a3607ba2f0028f5a0c7298ae98c4e705999171c7af",
      "003c852cde0c0dbe7999cb48347840ff2c16f9be05f7cb3840dd274adf9a3af0",
      "78d5c0a38e50c8729da0037c6594ba84c4b5401dd90b2d9b9b157e59a16ddfdb",
      "18bbf01c50c474bc47bb1906ce2885a0ed548fa71104c974db9e63a664b52d33"
    ],
    "CITY": [
      "c8142dca9fe6767c0163ad76c82000477177f44fe2444991826e58bae96ac74f",
      "b25f4f894b4122719a093d4afc010ea30308525468c61b0395b50d48998687de",
      "af78d7e11435bc8a40ad59471c871d0ca39fa98853e73cd9c3261e89fd44f3b3",
      "357dc0e4afd39861142d3aec4a2d106762fa156a20e6f0a8f842fa512f418994",
      "806b45927dbadcfae30508c886c691d5c5efecd23667312959fb6cc72d3287b5",
      "88e35c9f917d05e31da292435a0fc5e1f49a0c3c8910c0654959beb42425a562",
      "1e9614cb4a65421b783f8763f686f550ee342208a25467c47fcc92efc43fef9f",
      "56f66d5568af835627cf511159768656a8b9d1f76ebebea79b0ea3f477e3a001",
      "112a65476ed505ae5e801f6efb93a11e3105c5339ed7aeca361a25dcfed84486",
      "7df7433bfa039d52d36c149760ea3ba8d74fee2075d5327c3324e2a93d48b543"
    ],
    "TRIP": [
      "29bc9a744e321748d38d049faf9ea2d9e0fbe701204211c292ee867ea954b77c",
      "65dcee5ad9d579cab9ea8e37cbe6e3a9ba90272f62fbe06cb5bfab6659cfabaf",
      "b422c4dde30aa0ef586432628680d0eb05052adf85708786dc53ddc6e8b77bdf",
      "8b89802676782cda2f7959bb5fdae59aa1995d4b059d44307fca8de0591b2951",
      "9ccb5c3326063eb7d32d6372fb3f3be9479b93596e994d3f5b8b64b433e4acff",
      "cc690127ba3cbd5b0b2196e9247189e85fcd8f357e16e3bd56be5401c81279b8",
      "a61ce1dce9d4e83944427cfd5a02fc7a9909d36dd77fa27f4d4a6e3777174e19",
      "7cbead429806b319e5a4e2156e77b6dbdbc8c91dbc4476fd39905e98049ea45b",
      "11ddc8c0b89a1bdafa57989d65b556842b1d3914246e06c87469de2bbc491797",
      "686c39e8edf81008751a402c0df0075300d71e9015e41e74d8774586d0435d31"
    ],
    "BABY": [
      "2b9b37d9d143c06643ad8821be3cca0afe8ae3aa2e481e32933a03179df4cb61",
      "f2d8e8f60bf78239b2d3d1bdf64124984a879f6193c1529125c4fed4f1b9d07f",
      "84ffc3c43a8b0e3bfeda3301d128ef6858ee818c170cfe8e57fb41a324120275",
      "7eb13a94aa399015c57dca9dfe34676f4022b4bb1d8146b24883d71f082fb105",
      "db2a8f4c5ea0c46279bd881464e84a7bf83f16de56d86a0be68c31f6b548c035",
      "58ec85c7801ab21777d0dc234fc025b1f581679e0ee2a4d7bea996cccb248e35",
      "6fe27b2e431de2843af85f732b377f96b46c9d2475ea5d676ec57a90a35b20ae",
      "6d5952561c6d7035e2f9a4dc14d7dac772b24b66ab9709bdf41daea221b45245",
      "bd1461571e402947ae1f8fcb1229c6458b0c8529ee82c4828ba87069a3d77906",
      "2180e634e4da2ff9aff437ce093121669aeb280c9e8ac3c9acd96d55e7f217f8"
    ],
    "IDLE": [
      "2c2cb7aac831f1d491812a8782f7c924718bfa93ff676cfd90de522906819d0a",
      "c58dd7b9d38e38c4f720c3a20dea9e8dd16330fb7094304640827ba15fc6cd22",
      "14d2d799c44789cec1d276043736b23803620c25a81ecb15ea21b4ec32d4e204",
      "fba7d8e80724f99da304b656236ef9c294f9a1bfbff004100f8db97bba3cd22f",
      "f5db4471b971a315a7523d04f8f2dc7451c2814742b04fcf4f98ad6791db4024",
      "7d6f609e61321b9dd1a3e299db872942bdc04e08e176c0d451fbfe7ba8605741",
      "8e03596675a90fb99d566f76dfb83f8923a92902b40173e4e4bab45509cce2b1",
      "d4ab56c1c74a52773ca697236693241ac50bde97fa86379ebb32ed7ffea10dcb",
      "da12702d1559ed151aedfa06550ffc4f976555a82875ffb0fce6b02f05ee4121",
      "337a232b14f1929daf4220e665de81c0d81f8769f0001e66e8c2388d7ecf4a6c"
    ]
  };
  // END LICENSE HASHES
  const enc = new TextEncoder();
  const sets = {};

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];

  function rotr(x, n) {
    return ((x >>> n) | (x << (32 - n))) >>> 0;
  }

  function sha256Hex(text) {
    const bytes = enc.encode(text);
    const total = Math.ceil((bytes.length + 9) / 64) * 64;
    const buffer = new Uint8Array(total);
    buffer.set(bytes);
    buffer[bytes.length] = 0x80;
    const view = new DataView(buffer.buffer);
    const bitLength = bytes.length * 8;
    view.setUint32(total - 8, Math.floor(bitLength / 0x100000000), false);
    view.setUint32(total - 4, bitLength >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let offset = 0; offset < total; offset += 64) {
      for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i += 1) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i += 1) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map((x) => x.toString(16).padStart(8, '0')).join('');
  }

  async function sha(text) {
    if (globalThis.crypto && crypto.subtle) {
      try {
        const buffer = await crypto.subtle.digest('SHA-256', enc.encode(text));
        return Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch (_) { /* HTTP 非安全上下文时回退 */ }
    }
    return sha256Hex(text);
  }

  function normalized(code) {
    return (code || '').trim().toUpperCase();
  }

  async function verify(app, code) {
    const value = normalized(code);
    const parts = value.split('-');
    if (parts.length !== 3 || parts[0] !== app) return false;
    if (!/^[0-9A-F]{8}$/.test(parts[1]) || !/^[0-9A-F]{8}$/.test(parts[2])) return false;
    if (!HASHES[app]) return false;
    if (!sets[app]) sets[app] = new Set(HASHES[app]);
    return sets[app].has(await sha(value));
  }

  function isPro(app) {
    return localStorage.getItem(`pro.${app}`) === '1';
  }

  function setPro(app) {
    localStorage.setItem(`pro.${app}`, '1');
  }

  function wire(app, { modal, input, activate, close, openers, onChange }) {
    const open = () => modal.classList.add('show');
    const shut = () => modal.classList.remove('show');
    openers.forEach((el) => el && el.addEventListener('click', open));
    close && close.addEventListener('click', shut);
    activate && activate.addEventListener('click', async () => {
      const code = input.value.trim();
      if (await verify(app, code)) {
        setPro(app);
        shut();
        onChange && onChange(true);
      } else {
        input.focus();
        input.select();
        const toast = document.querySelector('.toast');
        if (toast) {
          toast.textContent = '授权码无效，请检查是否复制完整';
          toast.classList.add('show');
          setTimeout(() => toast.classList.remove('show'), 2400);
        }
      }
    });
    return { open, shut };
  }

  return { verify, isPro, setPro, wire };
})();
