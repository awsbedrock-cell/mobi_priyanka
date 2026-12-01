/** Sources and licences of the product photos (Wikimedia Commons). Shown under Settings → Photo credits. */
export const photoCredits: Array<{ productId: string; file: string; author: string; license: string }> = [
  { productId: 'p1', file: 'Back view of iPhone 16 Ultramarine.jpg', author: 'メイド理世', license: 'CC BY-SA 4.0' },
  { productId: 'p2', file: 'Samsung Galaxy S25+.jpg', author: 'Jakub CA', license: 'CC BY 4.0' },
  { productId: 'p3', file: 'OnePlus 13 back.jpg', author: 'Maksdroider', license: 'CC BY-SA 4.0' },
  { productId: 'p4', file: 'Nothing Phone (3a) Pro 20250628.jpg', author: 'Steven Sun', license: 'Public domain' },
  { productId: 'p5', file: 'Redmi Note 14 Pro (1).jpg', author: '茅野ふたば', license: 'CC BY-SA 4.0' },
  { productId: 'p6', file: 'Sony-WH-1000XM3-kabellose-Bluetooth-Noise-Cancelling-Kopfhoerer.4.jpg', author: 'www.digitalpush.net', license: 'CC BY 4.0' },
  { productId: 'p7', file: 'Fifth-generation AirPods in their charging case.jpg', author: 'Cheeseburgahhh', license: 'CC BY-SA 4.0' },
  { productId: 'p8', file: 'Huawei Smartwatch Fit 2.jpg', author: 'D Eaketts', license: 'CC BY-SA 4.0' },
  { productId: 'p9', file: 'Galaxy Watch 7.jpg', author: 'Kyu3a', license: 'CC BY-SA 4.0' },
  { productId: 'p10', file: 'Apple iPhone 17 Silicone Case (Black).jpg', author: '茅野ふたば', license: 'CC BY-SA 4.0' },
  { productId: 'p11', file: 'Shuk hacarmel mobile cases collection.jpg', author: 'טבעת-זרם', license: 'CC BY-SA 4.0' },
  { productId: 'p12', file: 'محافظ صفحه نمایش حریم شخصی.jpg', author: 'admin', license: 'CC0' },
  { productId: 'p13', file: 'Anker-PowerPort-40W-5-Port-USB-Ladegeraet.jpg', author: 'www.digitalpush.net', license: 'CC BY 4.0' },
  { productId: 'p14', file: 'Anker Fusion White.jpg', author: '之乎', license: 'CC BY-SA 4.0' },
  { productId: 'p15', file: 'Amazon Basics Lightning to USB-C Cable.jpg', author: 'KKPCW（Kyu3）', license: 'CC BY-SA 4.0' },
  { productId: 'p16', file: 'JBL GO2 Bluetooth speaker 00 10 27 681000 (turned upright).jpeg', author: 'Pittigrilli', license: 'CC BY-SA 4.0' },
]

export const commonsUrl = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`
