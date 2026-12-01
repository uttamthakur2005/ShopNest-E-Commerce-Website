require('dotenv').config()

const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const userModel = require('./src/models/user.model')
const productModel = require('./src/models/product.model')
const orderModel = require('./src/models/order.model')
const paymentModel = require('./src/models/payment.model')

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`
const catalogueProduct = (id, name, description, price, category, subcategory, imageId, stock, rating = 4.5) => ({
    _id: id <= 43
        ? `6600000000000000000000${String(id).padStart(2, '0')}`
        : `661${'0'.repeat(15)}${String(id).padStart(6, '0')}`,
    name,
    description,
    price,
    category,
    subcategory,
    imageUrl: photo(imageId),
    stock,
    rating,
    numReviews: 24 + id * 3
})

const products = [
    {
        _id: '650000000000000000000001',
        name: 'Everyday Backpack',
        description: 'A lightweight everyday backpack with a roomy main compartment and practical pockets.',
        price: 1299,
        category: 'Accessories',
        subcategory: 'Bags',
        imageUrl: photo('photo-1553062407-98eeb64c6a62'),
        stock: 18,
        rating: 4.7,
        numReviews: 83
    },
    {
        _id: '650000000000000000000002',
        name: 'Classic Cotton T-Shirt',
        description: 'A soft, breathable cotton tee with a relaxed everyday fit.',
        price: 799,
        category: 'Clothing',
        subcategory: "Men's",
        imageUrl: photo('photo-1521572163474-6864f9cf17ab'),
        stock: 9,
        rating: 4.6,
        numReviews: 57
    },
    {
        _id: '650000000000000000000003',
        name: 'Insulated Travel Mug',
        description: 'A reusable insulated mug that keeps your favourite drinks ready for the road.',
        price: 499,
        category: 'Home & Living',
        subcategory: 'Kitchen',
        imageUrl: photo('photo-1514228742587-6b1558fcca3d'),
        stock: 14,
        rating: 4.8,
        numReviews: 42
    },
    catalogueProduct(1, 'Everyday Oxford Shirt', 'A polished cotton Oxford shirt designed for workdays, weekends, and everything between.', 1499, 'Clothing', "Men's", 'photo-1598033129183-c4f50c736f10', 24, 4.6),
    catalogueProduct(2, 'Relaxed Denim Jacket', 'An easy layer in classic denim with a comfortable fit and timeless details.', 2299, 'Clothing', "Men's", 'photo-1523398002811-999ca8dec234', 13, 4.7),
    catalogueProduct(3, 'Everyday Polo Tee', 'A breathable polo with a neat collar and soft feel for all-day comfort.', 999, 'Clothing', "Men's", 'photo-1581655353564-df123a1eb820', 31, 4.4),
    catalogueProduct(4, 'Linen Blend Trousers', 'Lightweight straight-leg trousers made for a relaxed, comfortable day.', 1799, 'Clothing', "Men's", 'photo-1473966968600-fa801b869a1a', 18, 4.5),
    catalogueProduct(5, 'Linen Wrap Dress', 'A breezy wrap dress with a flattering silhouette and an easy, throw-on feel.', 2199, 'Clothing', "Women's", 'photo-1490481651871-ab68de25d43d', 16, 4.8),
    catalogueProduct(6, 'Soft Knit Cardigan', 'A cosy layering piece in a soft knit that feels right through every season.', 1899, 'Clothing', "Women's", 'photo-1434389677669-e08b4cac3105', 12, 4.7),
    catalogueProduct(7, 'Everyday Cotton Kurta', 'A comfortable cotton kurta with an easy fit for everyday plans and celebrations.', 1299, 'Clothing', "Women's", 'photo-1598554747436-c9293d6a588f', 22, 4.5),
    catalogueProduct(8, 'Wide-Leg Casual Pants', 'Soft, versatile wide-leg pants with a relaxed waist and all-day movement.', 1599, 'Clothing', "Women's", 'photo-1483985988355-763728e1935b', 19, 4.6),
    catalogueProduct(9, 'Little Explorer Hoodie', 'A soft cotton-blend hoodie for little adventures, playtime, and cosy weekends.', 899, 'Clothing', "Kids'", 'photo-1519238263530-99bdd11df2ea', 27, 4.7),
    catalogueProduct(10, 'Kids Denim Dungarees', 'Easy-to-layer denim dungarees with adjustable straps and practical pockets.', 1199, 'Clothing', "Kids'", 'photo-1503919005314-30d93d07d823', 15, 4.6),
    catalogueProduct(11, 'Play-All-Day Graphic Tee', 'A cheerful, comfortable tee made for school days, play dates, and weekends.', 499, 'Clothing', "Kids'", 'photo-1516627145497-ae6968895b74', 34, 4.5),
    catalogueProduct(12, 'Comfy Kids Sneakers', 'Lightweight everyday sneakers with a flexible sole for growing feet.', 1099, 'Clothing', "Kids'", 'photo-1542291026-7eec264c27ff', 20, 4.4),
    catalogueProduct(13, 'Nova 5G Smartphone', 'A fast, bright 5G smartphone with a crisp display and all-day battery life.', 24999, 'Electronics', 'Mobile Phones', 'photo-1511707171634-5f897ff02aa9', 12, 4.7),
    catalogueProduct(14, 'PixelView Pro Smartphone', 'Capture sharp everyday photos and enjoy smooth performance in a pocket-friendly design.', 32999, 'Electronics', 'Mobile Phones', 'photo-1598327105666-5b89351aff97', 9, 4.6),
    catalogueProduct(15, 'Pocket One Smartphone', 'A dependable everyday phone with a vivid screen, quick charging, and ample storage.', 16999, 'Electronics', 'Mobile Phones', 'photo-1512499617640-c74ae3a79d37', 17, 4.4),
    catalogueProduct(16, 'Tab Air 10 Tablet', 'A lightweight tablet for reading, streaming, notes, and life on the go.', 18999, 'Electronics', 'Mobile Phones', 'photo-1544244015-0df4b3ffc6b0', 11, 4.5),
    catalogueProduct(17, 'StudioBook 14 Laptop', 'A slim everyday laptop with a responsive keyboard and a sharp 14-inch display.', 58999, 'Electronics', 'Laptops', 'photo-1496181133206-80ce9b88a853', 8, 4.8),
    catalogueProduct(18, 'CreatorBook Laptop', 'A capable laptop for creative projects, multitasking, and focused work sessions.', 74999, 'Electronics', 'Laptops', 'photo-1517336714731-489689fd1ca8', 6, 4.7),
    catalogueProduct(19, 'Everyday 15 Laptop', 'A reliable, roomy-screen laptop for study, home, and everyday productivity.', 44999, 'Electronics', 'Laptops', 'photo-1588872657578-7efd1f1555ed', 10, 4.5),
    catalogueProduct(20, 'LiteBook Go Laptop', 'A compact laptop with a long-lasting battery for work wherever the day takes you.', 37999, 'Electronics', 'Laptops', 'photo-1593642632823-8f785ba67e45', 14, 4.4),
    catalogueProduct(21, 'CineView 55-inch 4K TV', 'Bring movie nights home with a detailed 4K screen and immersive picture quality.', 42999, 'Electronics', 'Televisions', 'photo-1593359677879-a4bb92f829d1', 7, 4.8),
    catalogueProduct(22, 'SmartView 43-inch TV', 'A sharp smart television with easy access to your favourite streaming apps.', 28999, 'Electronics', 'Televisions', 'photo-1574375927938-d5a98e8ffe85', 11, 4.6),
    catalogueProduct(23, 'CinemaMax 65-inch TV', 'A big-screen 4K television built for sports, movies, and family viewing.', 64999, 'Electronics', 'Televisions', 'photo-1461151304267-38535e780c79', 5, 4.7),
    catalogueProduct(24, 'Vision 32-inch Smart TV', 'A room-friendly smart TV with a clear HD picture and simple connectivity.', 16999, 'Electronics', 'Televisions', 'photo-1593784991095-a205069470b6', 13, 4.3),
    catalogueProduct(25, 'FrostLine Double-Door Fridge', 'A spacious, energy-conscious refrigerator with flexible shelves and even cooling.', 37999, 'Electronics', 'Refrigerators', 'photo-1571175443880-49e1d25b2bc5', 6, 4.6),
    catalogueProduct(26, 'CoolNest Single-Door Fridge', 'A compact refrigerator that keeps everyday essentials fresh and organised.', 18999, 'Electronics', 'Refrigerators', 'photo-1584568694244-14fbdf83bd30', 9, 4.5),
    catalogueProduct(27, 'FamilyFresh Frost-Free Fridge', 'A family-sized frost-free refrigerator with thoughtful storage and steady cooling.', 45999, 'Electronics', 'Refrigerators', 'photo-1626806787461-102c1bfaaea1', 4, 4.7),
    catalogueProduct(28, 'WashDay Front-Load Washer', 'A quiet, efficient washing machine with gentle cycles for everyday laundry.', 31999, 'Electronics', 'Home Appliances', 'photo-1626806787461-102c1bfaaea1', 7, 4.5),
    catalogueProduct(29, 'SoundFlow Wireless Headphones', 'Comfortable over-ear headphones with rich sound for commutes and focus time.', 3999, 'Electronics', 'Audio', 'photo-1505740420928-5e560c06d30e', 21, 4.8),
    catalogueProduct(30, 'StudioBeat Bluetooth Headphones', 'Wireless headphones with a balanced sound profile and a foldable design.', 2799, 'Electronics', 'Audio', 'photo-1484704849700-f032a568e944', 16, 4.6),
    catalogueProduct(31, 'PocketBoom Portable Speaker', 'A compact Bluetooth speaker with room-filling sound for get-togethers and travel.', 2499, 'Electronics', 'Audio', 'photo-1608043152269-423dbba4e7e1', 18, 4.5),
    catalogueProduct(32, 'AirBeat Wireless Earbuds', 'Lightweight wireless earbuds with a snug fit and a handy charging case.', 1999, 'Electronics', 'Audio', 'photo-1606220945770-b5b6c2c55bf1', 25, 4.4),
    catalogueProduct(33, 'ActiveTime Smartwatch', 'Track daily movement, check notifications, and stay on top of your routine.', 4999, 'Electronics', 'Wearables', 'photo-1523275335684-37898b6baf30', 13, 4.6),
    catalogueProduct(34, 'PulseFit Fitness Watch', 'A lightweight fitness watch with activity tracking and an easy-to-read display.', 3499, 'Electronics', 'Wearables', 'photo-1546868871-7041f2a55e12', 15, 4.5),
    catalogueProduct(35, 'Everyday Mirrorless Camera', 'A compact mirrorless camera for travel, family moments, and creative projects.', 54999, 'Electronics', 'Cameras', 'photo-1516035069371-29a1b244cc32', 5, 4.8),
    catalogueProduct(36, 'InstantClick Compact Camera', 'A simple compact camera that makes it easy to capture and share everyday moments.', 12999, 'Electronics', 'Cameras', 'photo-1526170375885-4d8ecf77b99f', 8, 4.4),
    catalogueProduct(37, 'Lounge Day Sofa', 'A comfortable, clean-lined sofa that makes a welcoming centrepiece for your living room.', 28999, 'Home & Living', 'Furniture', 'photo-1555041469-a586c61ea9bc', 4, 4.8),
    catalogueProduct(38, 'WarmGlow Table Lamp', 'A sculptural table lamp that adds a warm, calm glow to your favourite corner.', 2499, 'Home & Living', 'Lighting', 'photo-1507473885765-e6ed057f782c', 19, 4.7),
    catalogueProduct(39, 'Sunday Ceramic Dinner Set', 'A durable ceramic dinner set with simple shapes for everyday meals and hosting.', 3299, 'Home & Living', 'Kitchen', 'photo-1490312278390-ab64016e0aa9', 12, 4.5),
    catalogueProduct(40, 'SoftWeave Cushion Covers', 'Textured cushion covers that bring a relaxed, considered finish to your space.', 899, 'Home & Living', 'Home Decor', 'photo-1584100936595-c0654b55a2e2', 30, 4.4),
    catalogueProduct(41, 'Weekend Crossbody Bag', 'A hands-free everyday bag with room for the essentials and an adjustable strap.', 1799, 'Accessories', 'Bags', 'photo-1548036328-c9fa89d128fa', 17, 4.7),
    catalogueProduct(42, 'City Walk Sneakers', 'Versatile low-top sneakers with a cushioned feel for long days on your feet.', 2499, 'Accessories', 'Footwear', 'photo-1525966222134-fcfa99b8ae77', 22, 4.5),
    catalogueProduct(43, 'Daily Carry Backpack', 'A durable, organised backpack with a padded laptop sleeve and weather-ready finish.', 2999, 'Accessories', 'Bags', 'photo-1553062407-98eeb64c6a62', 11, 4.6)
]

const catalogueSections = [
    {
        category: 'Clothing',
        subcategory: "Men's",
        styles: ['Oxford Cotton Shirt', 'Relaxed Crew T-Shirt', 'Weekend Chinos', 'Everyday Hoodie', 'Lightweight Overshirt'],
        colors: ['Navy', 'Olive', 'Sand', 'Charcoal'],
        description: 'Comfortable menswear made for daily plans, easy layering, and long-lasting wear.',
        price: 799,
        priceStep: 220,
        images: ['photo-1521572163474-6864f9cf17ab', 'photo-1598033129183-c4f50c736f10', 'photo-1523398002811-999ca8dec234', 'photo-1581655353564-df123a1eb820']
    },
    {
        category: 'Clothing',
        subcategory: "Women's",
        styles: ['Linen Wrap Dress', 'Soft Knit Cardigan', 'Everyday Cotton Kurta', 'Wide-Leg Casual Pants', 'Classic Button Blouse'],
        colors: ['Ivory', 'Sage', 'Rose', 'Navy'],
        description: 'Thoughtful womenswear in comfortable fabrics, easy shapes, and versatile colours.',
        price: 999,
        priceStep: 260,
        images: ['photo-1490481651871-ab68de25d43d', 'photo-1434389677669-e08b4cac3105', 'photo-1598554747436-c9293d6a588f', 'photo-1483985988355-763728e1935b']
    },
    {
        category: 'Clothing',
        subcategory: "Kids'",
        styles: ['Little Explorer Hoodie', 'Kids Denim Dungarees', 'Play-All-Day Graphic Tee', 'Comfy Kids Sneakers', 'Cosy Zip Jacket'],
        colors: ['Blue', 'Mint', 'Coral', 'Mustard'],
        description: 'Soft, practical kidswear designed for play, school days, and growing adventures.',
        price: 499,
        priceStep: 180,
        images: ['photo-1519238263530-99bdd11df2ea', 'photo-1503919005314-30d93d07d823', 'photo-1516627145497-ae6968895b74', 'photo-1542291026-7eec264c27ff']
    },
    {
        category: 'Electronics',
        subcategory: 'Mobile Phones',
        styles: ['Nova 5G Smartphone', 'PixelView Pro Phone', 'Pocket One Smartphone', 'Tab Air Tablet', 'Everyday Max Phone'],
        colors: ['Graphite', 'Silver', 'Blue', 'Green'],
        description: 'Reliable connected devices with vivid displays, useful features, and all-day performance.',
        price: 12999,
        priceStep: 6500,
        images: ['photo-1511707171634-5f897ff02aa9', 'photo-1598327105666-5b89351aff97', 'photo-1512499617640-c74ae3a79d37', 'photo-1544244015-0df4b3ffc6b0']
    },
    {
        category: 'Electronics',
        subcategory: 'Laptops',
        styles: ['StudioBook Laptop', 'CreatorBook Laptop', 'Everyday 15 Laptop', 'LiteBook Go Laptop', 'ProWork Laptop'],
        colors: ['Silver', 'Space Grey', 'Midnight', 'Blue'],
        description: 'Everyday computing for study, work, creativity, and staying productive on the move.',
        price: 34999,
        priceStep: 9500,
        images: ['photo-1496181133206-80ce9b88a853', 'photo-1517336714731-489689fd1ca8', 'photo-1588872657578-7efd1f1555ed', 'photo-1593642632823-8f785ba67e45']
    },
    {
        category: 'Electronics',
        subcategory: 'Televisions',
        styles: ['CineView 4K TV', 'SmartView LED TV', 'CinemaMax Ultra TV', 'Vision Smart TV', 'HomeScreen QLED TV'],
        colors: ['43-inch', '50-inch', '55-inch', '65-inch'],
        description: 'Bring movie nights and match days to life with crisp picture quality and smart features.',
        price: 16999,
        priceStep: 12500,
        images: ['photo-1593359677879-a4bb92f829d1', 'photo-1574375927938-d5a98e8ffe85', 'photo-1461151304267-38535e780c79', 'photo-1593784991095-a205069470b6']
    },
    {
        category: 'Electronics',
        subcategory: 'Refrigerators',
        styles: ['FrostLine Double-Door Fridge', 'CoolNest Single-Door Fridge', 'FamilyFresh Frost-Free Fridge', 'FreshKeep Convertible Fridge', 'ChillSpace Smart Fridge'],
        colors: ['Silver', 'Graphite', 'White', 'Steel'],
        description: 'Keep groceries fresh and organised with flexible storage and dependable cooling.',
        price: 17999,
        priceStep: 8500,
        images: ['photo-1571175443880-49e1d25b2bc5', 'photo-1584568694244-14fbdf83bd30', 'photo-1626806787461-102c1bfaaea1', 'photo-1570222094114-d054a817e56b']
    },
    {
        category: 'Electronics',
        subcategory: 'Home Appliances',
        styles: ['WashDay Front-Load Washer', 'QuickWash Top-Load Washer', 'SteamCare Washer Dryer', 'CleanHome Dishwasher', 'BreezePro Air Purifier'],
        colors: ['White', 'Silver', 'Graphite', 'Black'],
        description: 'Practical home appliances that make everyday routines easier and more efficient.',
        price: 8999,
        priceStep: 7200,
        images: ['photo-1626806787461-102c1bfaaea1', 'photo-1570222094114-d054a817e56b', 'photo-1584568694244-14fbdf83bd30', 'photo-1571175443880-49e1d25b2bc5']
    },
    {
        category: 'Electronics',
        subcategory: 'Audio',
        styles: ['SoundFlow Wireless Headphones', 'StudioBeat Bluetooth Headphones', 'PocketBoom Portable Speaker', 'AirBeat Wireless Earbuds', 'DeepBass Soundbar'],
        colors: ['Black', 'White', 'Navy', 'Stone'],
        description: 'Enjoy clear, immersive sound at home, at work, and everywhere in between.',
        price: 1499,
        priceStep: 1200,
        images: ['photo-1505740420928-5e560c06d30e', 'photo-1484704849700-f032a568e944', 'photo-1608043152269-423dbba4e7e1', 'photo-1606220945770-b5b6c2c55bf1']
    },
    {
        category: 'Electronics',
        subcategory: 'Wearables',
        styles: ['ActiveTime Smartwatch', 'PulseFit Fitness Watch', 'Everyday Smart Band', 'MoveMore GPS Watch', 'TrackDay Kids Watch'],
        colors: ['Black', 'Silver', 'Rose Gold', 'Sage'],
        description: 'Helpful wearable tech for tracking activity, checking in, and staying on schedule.',
        price: 1499,
        priceStep: 1700,
        images: ['photo-1523275335684-37898b6baf30', 'photo-1546868871-7041f2a55e12', 'photo-1579586337278-3befd40fd17a', 'photo-1523275335684-37898b6baf30']
    },
    {
        category: 'Electronics',
        subcategory: 'Cameras',
        styles: ['Everyday Mirrorless Camera', 'InstantClick Compact Camera', 'TravelZoom Digital Camera', 'Creator 4K Camera', 'PocketShot Action Camera'],
        colors: ['Black', 'Silver', 'Graphite', 'White'],
        description: 'Capture everyday moments, creative projects, and trips with confidence and clarity.',
        price: 9999,
        priceStep: 11500,
        images: ['photo-1516035069371-29a1b244cc32', 'photo-1526170375885-4d8ecf77b99f', 'photo-1516035069371-29a1b244cc32', 'photo-1526170375885-4d8ecf77b99f']
    },
    {
        category: 'Home & Living',
        subcategory: 'Kitchen',
        styles: ['Sunday Ceramic Dinner Set', 'Insulated Travel Mug', 'Stoneware Serving Bowl', 'BrewDay Coffee Press', 'Everyday Glass Set'],
        colors: ['Cream', 'Sage', 'Terracotta', 'Slate'],
        description: 'Useful kitchen favourites for relaxed breakfasts, quick dinners, and sharing a meal.',
        price: 399,
        priceStep: 550,
        images: ['photo-1490312278390-ab64016e0aa9', 'photo-1514228742587-6b1558fcca3d', 'photo-1490312278390-ab64016e0aa9', 'photo-1514228742587-6b1558fcca3d']
    },
    {
        category: 'Home & Living',
        subcategory: 'Furniture',
        styles: ['Lounge Day Sofa', 'CalmWood Side Table', 'SoftRest Accent Chair', 'Gather Round Coffee Table', 'Everyday Bookcase'],
        colors: ['Natural Oak', 'Walnut', 'Warm Grey', 'Cream'],
        description: 'Comfortable, considered furniture pieces that make a room feel more like home.',
        price: 4999,
        priceStep: 5000,
        images: ['photo-1555041469-a586c61ea9bc', 'photo-1493663284031-b7e3aefcae8e', 'photo-1505693416388-ac5ce068fe85', 'photo-1505693416388-ac5ce068fe85']
    },
    {
        category: 'Home & Living',
        subcategory: 'Lighting',
        styles: ['WarmGlow Table Lamp', 'SoftHalo Pendant Light', 'CornerBeam Floor Lamp', 'Reading Nook Desk Lamp', 'DawnGlow Wall Light'],
        colors: ['Brass', 'Matte Black', 'Ivory', 'Natural'],
        description: 'Warm, inviting lighting to brighten a reading nook, bedside, or living space.',
        price: 999,
        priceStep: 950,
        images: ['photo-1507473885765-e6ed057f782c', 'photo-1507473885765-e6ed057f782c', 'photo-1507473885765-e6ed057f782c', 'photo-1507473885765-e6ed057f782c']
    },
    {
        category: 'Home & Living',
        subcategory: 'Home Decor',
        styles: ['SoftWeave Cushion Covers', 'CalmSpace Ceramic Vase', 'Everyday Woven Throw', 'SimpleShape Wall Art', 'Little Green Planter'],
        colors: ['Terracotta', 'Sage', 'Sand', 'Indigo'],
        description: 'Small finishing touches that bring texture, warmth, and personality to your space.',
        price: 499,
        priceStep: 650,
        images: ['photo-1584100936595-c0654b55a2e2', 'photo-1490312278390-ab64016e0aa9', 'photo-1584100936595-c0654b55a2e2', 'photo-1490312278390-ab64016e0aa9']
    },
    {
        category: 'Accessories',
        subcategory: 'Bags',
        styles: ['Weekend Crossbody Bag', 'Daily Carry Backpack', 'Market Day Tote', 'City Commuter Duffel', 'Everyday Mini Sling'],
        colors: ['Black', 'Tan', 'Olive', 'Stone'],
        description: 'Well-organised bags for commutes, quick errands, weekend plans, and travel days.',
        price: 799,
        priceStep: 900,
        images: ['photo-1548036328-c9fa89d128fa', 'photo-1553062407-98eeb64c6a62', 'photo-1548036328-c9fa89d128fa', 'photo-1553062407-98eeb64c6a62']
    },
    {
        category: 'Accessories',
        subcategory: 'Footwear',
        styles: ['City Walk Sneakers', 'EasyDay Canvas Shoes', 'Weekend Slip-On Shoes', 'TrailReady Trainers', 'Classic Court Sneakers'],
        colors: ['White', 'Black', 'Sand', 'Navy'],
        description: 'Comfortable everyday footwear with versatile colours and a reliable all-day feel.',
        price: 999,
        priceStep: 850,
        images: ['photo-1525966222134-fcfa99b8ae77', 'photo-1542291026-7eec264c27ff', 'photo-1525966222134-fcfa99b8ae77', 'photo-1542291026-7eec264c27ff']
    }
]

let nextGeneratedProductId = 44
for (const [sectionIndex, section] of catalogueSections.entries()) {
    const existingCount = products.filter((product) =>
        product.category === section.category && product.subcategory === section.subcategory
    ).length

    for (let index = existingCount; index < 20; index += 1) {
        const styleIndex = Math.floor(index / section.colors.length)
        const color = section.colors[index % section.colors.length]
        const style = section.styles[styleIndex]
        const price = section.price + styleIndex * section.priceStep + (index % section.colors.length) * 50
        const stock = 5 + ((index * 7 + sectionIndex * 3) % 25)
        const rating = Number((4.1 + (index % 9) * 0.1).toFixed(1))

        products.push(catalogueProduct(
            nextGeneratedProductId,
            `${style} — ${color}`,
            `${section.description} This ${color.toLowerCase()} edition is a thoughtful pick for everyday use.`,
            price,
            section.category,
            section.subcategory,
            section.images[index % section.images.length],
            stock,
            rating
        ))
        nextGeneratedProductId += 1
    }
}

for (const section of catalogueSections) {
    const count = products.filter((product) =>
        product.category === section.category && product.subcategory === section.subcategory
    ).length
    if (count !== 20) {
        throw new Error(`Seed section ${section.category}/${section.subcategory} must contain exactly 20 products; found ${count}`)
    }
}

const customers = [
    { name: 'Demo Customer One', email: 'seed.customer1@shopnest.local' },
    { name: 'Demo Customer Two', email: 'seed.customer2@shopnest.local' },
    { name: 'Demo Customer Three', email: 'seed.customer3@shopnest.local' }
]

const address = {
    address: '1 Demo Street',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    country: 'India'
}

const findOrCreateUser = async ({ name, email, role, password }) => {
    let user = await userModel.findOne({ email })

    if (user) {
        if (user.role !== role) {
            throw new Error(`Existing seed account ${email} does not have role ${role}`)
        }
        return user
    }

    if (!password) {
        throw new Error(`Set a password for seed account ${email} in backend/.env`)
    }

    user = await userModel.create({
        name,
        email,
        password: await bcrypt.hash(password, 10),
        role,
        verified: true
    })

    return user
}

const upsertById = (model, id, document) => model.findOneAndUpdate(
    { _id: id },
    { $setOnInsert: document },
    { upsert: true, returnDocument: 'after', runValidators: true }
)

const upsertProductById = (product) => {
    const { _id, stock, ...catalogueDetails } = product
    return productModel.findOneAndUpdate(
        { _id },
        { $set: catalogueDetails, $setOnInsert: { stock } },
        { upsert: true, returnDocument: 'after', runValidators: true }
    )
}

const seed = async () => {
    if (process.env.NODE_ENV === 'production' || process.env.SEED_DEMO_DATA !== 'true') {
        throw new Error('Seeding is disabled. Set SEED_DEMO_DATA=true in a non-production environment.')
    }

    if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI is required')
    }

    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase()
    const adminName = process.env.SEED_ADMIN_NAME?.trim()
    if (!adminEmail || !adminName) {
        throw new Error('SEED_ADMIN_NAME and SEED_ADMIN_EMAIL are required')
    }

    await mongoose.connect(process.env.MONGO_URI)

    const admin = await findOrCreateUser({
        name: adminName,
        email: adminEmail,
        role: 'admin',
        password: process.env.SEED_ADMIN_PASSWORD
    })

    const seededCustomers = []
    for (const customer of customers) {
        seededCustomers.push(await findOrCreateUser({
            ...customer,
            role: 'user',
            password: process.env.SEED_USER_PASSWORD
        }))
    }

    const seededProducts = []
    for (const product of products) {
        seededProducts.push(await upsertProductById(product))
    }

    const demoOrders = [
        {
            _id: '650000000000000000000101',
            user: seededCustomers[0]._id,
            orderItems: [{
                product: seededProducts[1]._id,
                name: seededProducts[1].name,
                quantity: 2,
                price: seededProducts[1].price,
                imageUrl: seededProducts[1].imageUrl
            }],
            shippingAddress: address,
            totalPrice: 1598,
            paymentStatus: 'paid',
            paidAt: new Date('2026-11-20T12:00:00.000Z'),
            status: 'processing'
        },
        {
            _id: '650000000000000000000102',
            user: seededCustomers[1]._id,
            orderItems: [{
                product: seededProducts[0]._id,
                name: seededProducts[0].name,
                quantity: 1,
                price: seededProducts[0].price,
                imageUrl: seededProducts[0].imageUrl
            }],
            shippingAddress: address,
            totalPrice: 1299,
            paymentStatus: 'pending',
            status: 'pending'
        },
        {
            _id: '650000000000000000000103',
            user: seededCustomers[2]._id,
            orderItems: [{
                product: seededProducts[2]._id,
                name: seededProducts[2].name,
                quantity: 1,
                price: seededProducts[2].price,
                imageUrl: seededProducts[2].imageUrl
            }],
            shippingAddress: address,
            totalPrice: 499,
            paymentStatus: 'paid',
            paidAt: new Date('2026-11-25T12:00:00.000Z'),
            status: 'delivered'
        }
    ]

    for (const [index, order] of demoOrders.entries()) {
        const seededOrder = await upsertById(orderModel, order._id, order)
        if (order.paymentStatus === 'paid') {
            await paymentModel.findOneAndUpdate(
                { order: seededOrder._id },
                {
                    $setOnInsert: {
                        order: seededOrder._id,
                        user: seededOrder.user,
                        razorpayOrderId: `seed_order_demo_${index + 1}`,
                        razorpayPaymentId: `seed_payment_demo_${index + 1}`,
                        amount: Math.round(seededOrder.totalPrice * 100),
                        currency: 'INR',
                        status: 'paid',
                        paidAt: seededOrder.paidAt
                    }
                },
                { upsert: true, returnDocument: 'after', runValidators: true }
            )
        }
    }

    console.log(`Seed complete: 1 admin, ${customers.length} customers, ${products.length} products, ${demoOrders.length} orders.`)
    console.log('Demo paid orders contribute ₹2,097 to analytics; seed payment IDs are not real Razorpay transactions.')
}

seed()
    .catch((err) => {
        console.error('Seed failed:', err.message)
        process.exitCode = 1
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect()
        }
    })