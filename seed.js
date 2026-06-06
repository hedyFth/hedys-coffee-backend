/**
 * seed.js — Full database seeder for Hedy's Coffee
 * Populates: Users, Categories, Products, Orders, Reviews
 *
 * Run:       node seed.js
 * Run+reset: node seed.js --reset
 *
 * Counts: 1 admin · 5 livreurs · 10 clients · 20 produits
 */

require('dotenv').config();
const mongoose = require('mongoose');

const User     = require('./src/models/User');
const Category = require('./src/models/Category');
const Product  = require('./src/models/Product');
const Order    = require('./src/models/Order');
const Review   = require('./src/models/Review');

const RESET = process.argv.includes('--reset');

// ─────────────────────────────────────────────
// 1. USERS  (1 admin · 5 livreurs · 10 clients)
// ─────────────────────────────────────────────
const USERS_RAW = [
    // ── Admin ────────────────────────────────
    {
        name: 'Hedi Administrateur',
        email: 'admin@hedyscoffee.com',
        password: 'Admin@1234',
        role: 'ADMIN',
        phone: '+21629389679',
        isVerified: true,
        isActive: true,
    },
    // ── Livreurs (5) ─────────────────────────
    {
        name: 'Aymen Trabelsi',
        email: 'aymen.livreur@hedyscoffee.com',
        password: 'Livreur@1234',
        role: 'DELIVERY',
        phone: '+21654112233',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Sami Bouazizi',
        email: 'sami.livreur@hedyscoffee.com',
        password: 'Livreur@1234',
        role: 'DELIVERY',
        phone: '+21655998877',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Youssef Mejri',
        email: 'youssef.livreur@hedyscoffee.com',
        password: 'Livreur@1234',
        role: 'DELIVERY',
        phone: '+21698776655',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Mariem Troudi',
        email: 'mariem.livreur@hedyscoffee.com',
        password: 'Livreur@1234',
        role: 'DELIVERY',
        phone: '+21622334455',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Karim Belhaj',
        email: 'karim.livreur@hedyscoffee.com',
        password: 'Livreur@1234',
        role: 'DELIVERY',
        phone: '+21699887766',
        isVerified: true,
        isActive: false,
    },
    // ── Clients (10) ─────────────────────────
    {
        name: 'Fatma Ben Ali',
        email: 'fatma@gmail.com',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21620112233',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Mohamed Chaabane',
        email: 'med.chaabane@gmail.com',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21671445566',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Ines Hamdi',
        email: 'ines.hamdi@outlook.com',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21693556677',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Khalil Sfar',
        email: 'khalil.sfar@gmail.com',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21652334455',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Rania Khlif',
        email: 'rania.khlif@gmail.com',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21645667788',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Omar Jemli',
        email: 'omar.jemli@yahoo.fr',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21699001122',
        isVerified: false,
        isActive: true,
    },
    {
        name: 'Sirine Karray',
        email: 'sirine.karray@gmail.com',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21658112233',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Bilel Hammouda',
        email: 'bilel.hammouda@gmail.com',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21672889900',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Nadia Bouchiba',
        email: 'nadia.bouchiba@outlook.com',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21694223344',
        isVerified: true,
        isActive: true,
    },
    {
        name: 'Amine Saidi',
        email: 'amine.saidi@yahoo.fr',
        password: 'Client@1234',
        role: 'CUSTOMER',
        phone: '+21655778899',
        isVerified: false,
        isActive: true,
    },
];

// ─────────────────────────────────────────────
// 2. CATEGORIES
// ─────────────────────────────────────────────
const CATEGORIES_RAW = [
    { name: 'Cafes chauds',  slug: 'cafes-chauds',  order: 1, description: 'Espresso, Cappuccino, Latte et plus encore.' },
    { name: 'Cafes froids',  slug: 'cafes-froids',  order: 2, description: 'Cold Brew, Iced Latte, Frappuccino.' },
    { name: 'Boissons',      slug: 'boissons',       order: 3, description: 'Jus frais, smoothies et limonades.' },
    { name: 'Snacks sucres', slug: 'snacks-sucres',  order: 4, description: 'Croissants, muffins, brownies et viennoiseries.' },
    { name: 'Snacks sales',  slug: 'snacks-sales',   order: 5, description: 'Sandwichs, toasts et quiches.' },
    { name: 'Menus',         slug: 'menus',          order: 6, description: 'Formules petit-dejeuner et dejeuner.' },
];

// ─────────────────────────────────────────────
// 3. PRODUCTS  (20 au total)
// ─────────────────────────────────────────────
function buildProducts(catMap) {
    return [
        // ── Cafes chauds (5) ──────────────────────
        {
            name: 'Espresso',
            description: `Un espresso serre et intense, extrait en 25 secondes avec nos grains arabica selectionnes. La base de toutes nos creations.`,
            price: 2.5,
            category: catMap['cafes-chauds'],
            tags: ['chaud', 'fort', 'classique'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400',
        },
        {
            name: 'Cappuccino',
            description: `Espresso onctueux surmonte d'une mousse de lait veloutee. L'equilibre parfait entre le cafe et le lait.`,
            price: 4.5,
            category: catMap['cafes-chauds'],
            tags: ['chaud', 'cremeux', 'classique'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1534040385115-33dcb3acba5b?w=400',
        },
        {
            name: 'Cafe Latte',
            description: `Espresso doux avec beaucoup de lait chaud et une fine couche de mousse. Doux et reconfortant.`,
            price: 4.8,
            category: catMap['cafes-chauds'],
            tags: ['chaud', 'doux', 'cremeux'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1561882468-9110d70d2a78?w=400',
        },
        {
            name: 'Americano',
            description: `Espresso allonge avec de l'eau chaude pour un cafe moins intense mais riche en aromes.`,
            price: 3.0,
            category: catMap['cafes-chauds'],
            tags: ['chaud', 'leger', 'classique'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1507133750040-4a8f57021571?w=400',
        },
        {
            name: 'Macchiato',
            description: `Espresso tache d'une cuillere de mousse de lait. Intensite du cafe avec une touche de douceur.`,
            price: 3.8,
            category: catMap['cafes-chauds'],
            tags: ['chaud', 'fort', 'classique'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=400',
        },
        // ── Cafes froids (4) ──────────────────────
        {
            name: 'Cold Brew',
            description: `Cafe infuse a froid pendant 12 heures pour une douceur naturelle et une faible acidite. Servi sur glace.`,
            price: 5.5,
            category: catMap['cafes-froids'],
            tags: ['froid', 'doux', 'rafraichissant'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400',
        },
        {
            name: 'Iced Latte',
            description: `Espresso refroidi sur glace avec du lait froid. Simple, frais et irresistible en ete.`,
            price: 5.0,
            category: catMap['cafes-froids'],
            tags: ['froid', 'doux', 'glace'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=400',
        },
        {
            name: 'Frappuccino Caramel',
            description: `Melange glace de cafe, lait, caramel et chantilly. La boisson gourmande par excellence.`,
            price: 6.5,
            category: catMap['cafes-froids'],
            tags: ['froid', 'sucre', 'gourmand', 'caramel'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400',
        },
        {
            name: 'Matcha Latte Glace',
            description: `Poudre de matcha japonais premium melangee a du lait d'avoine froid. Antioxydant et delicieux.`,
            price: 6.0,
            category: catMap['cafes-froids'],
            tags: ['froid', 'matcha', 'vegan', 'sain'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1626082927389-6cd097cee6b5?w=400',
        },
        // ── Boissons (3) ──────────────────────────
        {
            name: 'Jus orange frais',
            description: `Oranges pressees a la minute, 100% fraiches et naturelles. Sans sucre ajoute.`,
            price: 4.5,
            category: catMap['boissons'],
            tags: ['frais', 'naturel', 'vitamine', 'sans-cafeine'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400',
        },
        {
            name: 'Smoothie Fraises Banane',
            description: `Fraises fraiches et banane mixees avec du lait d'amande. Epais, fruite et energisant.`,
            price: 6.0,
            category: catMap['boissons'],
            tags: ['frais', 'fruite', 'vegan', 'sain'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1553530666-ba11a90a3cf8?w=400',
        },
        {
            name: 'Chocolat Chaud',
            description: `Chocolat noir 70% fondu dans du lait entier. Gourmand, chaud et reconfortant.`,
            price: 4.0,
            category: catMap['boissons'],
            tags: ['chaud', 'chocolat', 'reconfortant', 'sans-cafeine'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=400',
        },
        // ── Snacks sucres (4) ─────────────────────
        {
            name: 'Croissant beurre',
            description: `Croissant feuillete artisanal, croustillant a l'exterieur et fondant a l'interieur. Prepare chaque matin.`,
            price: 2.5,
            category: catMap['snacks-sucres'],
            tags: ['sucre', 'viennoiserie', 'frais'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400',
        },
        {
            name: 'Pain au chocolat',
            description: `Pate feuilletee genereuseement garnie de deux barres de chocolat noir de qualite.`,
            price: 3.0,
            category: catMap['snacks-sucres'],
            tags: ['sucre', 'chocolat', 'viennoiserie'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1608198093002-ad4e005484ec?w=400',
        },
        {
            name: 'Brownie Chocolat Noir',
            description: `Brownie dense et fondant au chocolat noir 72%. Croustillant en surface, coulant au coeur.`,
            price: 4.0,
            category: catMap['snacks-sucres'],
            tags: ['sucre', 'chocolat', 'fondant'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400',
        },
        {
            name: 'Cheesecake Fraises',
            description: `Cheesecake onctueux sur base de speculoos, garni d'un coulis de fraises fraiches.`,
            price: 5.5,
            category: catMap['snacks-sucres'],
            tags: ['sucre', 'fruite', 'cremeux'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400',
        },
        // ── Snacks sales (3) ──────────────────────
        {
            name: 'Sandwich Club Poulet',
            description: `Triple pain toaste avec poulet grille, bacon, salade, tomate, oeuf et mayo maison.`,
            price: 6.5,
            category: catMap['snacks-sales'],
            tags: ['sale', 'consistant', 'poulet'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400',
        },
        {
            name: 'Toast Avocat Oeuf',
            description: `Pain au levain toaste, puree d'avocat, oeuf poche coulant, graines de sesame et piment.`,
            price: 7.0,
            category: catMap['snacks-sales'],
            tags: ['sale', 'sain', 'vegetarien'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1588137378633-dea1336ce1e2?w=400',
        },
        {
            name: 'Wrap Thon Legumes',
            description: `Tortilla complete garnie de thon, legumes grilles, fromage frais et sauce citron-herbes.`,
            price: 6.0,
            category: catMap['snacks-sales'],
            tags: ['sale', 'leger', 'thon'],
            isFeatured: false,
            image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400',
        },
        // ── Menus (1) ─────────────────────────────
        {
            name: 'Menu Petit-dejeuner',
            description: `Cappuccino ou Latte au choix + Croissant au beurre + Jus d'orange frais. Le trio parfait pour bien commencer.`,
            price: 9.9,
            category: catMap['menus'],
            tags: ['menu', 'matin', 'complet'],
            isFeatured: true,
            image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=400',
        },
    ];
}

// ─────────────────────────────────────────────
// 4. ORDERS
// ─────────────────────────────────────────────
function buildOrders(users, products, adminId) {
    const clients  = users.filter(u => u.role === 'CUSTOMER');
    const livreurs = users.filter(u => u.role === 'DELIVERY' && u.isActive);

    const p = (name) => products.find(x => x.name === name);
    const c = (i)    => clients[i % clients.length];
    const l = (i)    => livreurs[i % livreurs.length];

    const now = new Date();
    const ago = (days, extraMs = 0) => new Date(now - days * 86400000 + extraMs);
    const mins = (n) => n * 60000;
    const hours = (n) => n * 3600000;

    return [
        // ── 1 · LIVREE (5 jours) ──────────────────
        {
            orderCode: 'CS-A1B2C3',
            customer: c(0)._id,
            customerName: c(0).name,
            customerPhone: c(0).phone,
            customerEmail: c(0).email,
            deliveryType: 'LIVRAISON',
            address: '12 Avenue Habib Bourguiba, Sousse 4000',
            deliveryFee: 5,
            items: [
                { product: p('Cappuccino')._id,       name: 'Cappuccino',       price: 4.5, qty: 2, notes: 'Extra mousse' },
                { product: p('Croissant beurre')._id, name: 'Croissant beurre', price: 2.5, qty: 2, notes: '' },
            ],
            subtotal: 14,
            totalPrice: 19,
            paymentMethod: 'CASH',
            status: 'LIVREE',
            assignedTo: l(0)._id,
            deliveredAt: ago(5),
            statusHistory: [
                { status: 'EN_ATTENTE',     timestamp: ago(5),           actorName: 'Systeme',             actor: null },
                { status: 'EN_PREPARATION', timestamp: ago(5, mins(10)), actorName: 'Hedi Administrateur', actor: adminId },
                { status: 'EN_LIVRAISON',   timestamp: ago(5, mins(30)), actorName: 'Aymen Trabelsi',      actor: l(0)._id },
                { status: 'LIVREE',         timestamp: ago(5, mins(60)), actorName: 'Aymen Trabelsi',      actor: l(0)._id },
            ],
        },
        // ── 2 · LIVREE (3 jours) ──────────────────
        {
            orderCode: 'CS-D4E5F6',
            customer: c(1)._id,
            customerName: c(1).name,
            customerPhone: c(1).phone,
            customerEmail: c(1).email,
            deliveryType: 'LIVRAISON',
            address: '7 Rue de Marseille, Hammam Sousse 4011',
            deliveryFee: 5,
            items: [
                { product: p('Cold Brew')._id,            name: 'Cold Brew',            price: 5.5, qty: 1, notes: '' },
                { product: p('Iced Latte')._id,           name: 'Iced Latte',           price: 5.0, qty: 1, notes: 'Sans glace' },
                { product: p('Brownie Chocolat Noir')._id, name: 'Brownie Chocolat Noir', price: 4.0, qty: 2, notes: '' },
            ],
            subtotal: 18.5,
            totalPrice: 23.5,
            paymentMethod: 'CASH',
            status: 'LIVREE',
            assignedTo: l(1)._id,
            deliveredAt: ago(3),
            statusHistory: [
                { status: 'EN_ATTENTE',     timestamp: ago(3),           actorName: 'Systeme',             actor: null },
                { status: 'EN_PREPARATION', timestamp: ago(3, mins(15)), actorName: 'Hedi Administrateur', actor: adminId },
                { status: 'EN_LIVRAISON',   timestamp: ago(3, mins(40)), actorName: 'Sami Bouazizi',       actor: l(1)._id },
                { status: 'LIVREE',         timestamp: ago(3, mins(70)), actorName: 'Sami Bouazizi',       actor: l(1)._id },
            ],
        },
        // ── 3 · LIVREE retrait (2 jours) ─────────
        {
            orderCode: 'CS-G7H8I9',
            customer: c(2)._id,
            customerName: c(2).name,
            customerPhone: c(2).phone,
            customerEmail: c(2).email,
            deliveryType: 'RETRAIT',
            address: '',
            deliveryFee: 0,
            items: [
                { product: p('Menu Petit-dejeuner')._id, name: 'Menu Petit-dejeuner', price: 9.9, qty: 1, notes: 'Latte a la place du cappuccino' },
                { product: p('Espresso')._id,            name: 'Espresso',            price: 2.5, qty: 1, notes: '' },
            ],
            subtotal: 12.4,
            totalPrice: 12.4,
            paymentMethod: 'CASH',
            status: 'LIVREE',
            assignedTo: null,
            deliveredAt: ago(2),
            statusHistory: [
                { status: 'EN_ATTENTE',     timestamp: ago(2),           actorName: 'Systeme',             actor: null },
                { status: 'EN_PREPARATION', timestamp: ago(2, mins(8)),  actorName: 'Hedi Administrateur', actor: adminId },
                { status: 'LIVREE',         timestamp: ago(2, mins(25)), actorName: 'Hedi Administrateur', actor: adminId },
            ],
        },
        // ── 4 · ANNULEE (1 jour) ──────────────────
        {
            orderCode: 'CS-J1K2L3',
            customer: c(3)._id,
            customerName: c(3).name,
            customerPhone: c(3).phone,
            customerEmail: c(3).email,
            deliveryType: 'LIVRAISON',
            address: '45 Rue Ibn Khaldoun, Monastir 5000',
            deliveryFee: 5,
            items: [
                { product: p('Frappuccino Caramel')._id, name: 'Frappuccino Caramel', price: 6.5, qty: 2, notes: '' },
                { product: p('Cheesecake Fraises')._id,  name: 'Cheesecake Fraises',  price: 5.5, qty: 1, notes: '' },
            ],
            subtotal: 18.5,
            totalPrice: 23.5,
            paymentMethod: 'CASH',
            status: 'ANNULEE',
            assignedTo: null,
            statusHistory: [
                { status: 'EN_ATTENTE',     timestamp: ago(1),           actorName: 'Systeme',             actor: null },
                { status: 'EN_PREPARATION', timestamp: ago(1, mins(12)), actorName: 'Hedi Administrateur', actor: adminId },
                { status: 'ANNULEE',        timestamp: ago(1, mins(20)), actorName: 'Hedi Administrateur', actor: adminId },
            ],
        },
        // ── 5 · EN_LIVRAISON (2 heures) ───────────
        {
            orderCode: 'CS-M4N5O6',
            customer: c(4)._id,
            customerName: c(4).name,
            customerPhone: c(4).phone,
            customerEmail: c(4).email,
            deliveryType: 'LIVRAISON',
            address: '23 Avenue de la Republique, Sousse 4000',
            deliveryFee: 5,
            items: [
                { product: p('Cafe Latte')._id,        name: 'Cafe Latte',       price: 4.8, qty: 1, notes: 'Lait vegetal' },
                { product: p('Toast Avocat Oeuf')._id, name: 'Toast Avocat Oeuf', price: 7.0, qty: 1, notes: '' },
            ],
            subtotal: 11.8,
            totalPrice: 16.8,
            paymentMethod: 'CASH',
            status: 'EN_LIVRAISON',
            assignedTo: l(2)._id,
            statusHistory: [
                { status: 'EN_ATTENTE',     timestamp: new Date(now - hours(2)),   actorName: 'Systeme',             actor: null },
                { status: 'EN_PREPARATION', timestamp: new Date(now - hours(1.8)), actorName: 'Hedi Administrateur', actor: adminId },
                { status: 'EN_LIVRAISON',   timestamp: new Date(now - hours(1)),   actorName: 'Youssef Mejri',       actor: l(2)._id },
            ],
        },
        // ── 6 · EN_PREPARATION (45 min) ───────────
        {
            orderCode: 'CS-P7Q8R9',
            customer: c(5)._id,
            customerName: c(5).name,
            customerPhone: c(5).phone,
            customerEmail: c(5).email,
            deliveryType: 'LIVRAISON',
            address: '8 Rue Taieb Mhiri, Sousse 4000',
            deliveryFee: 5,
            items: [
                { product: p('Menu Petit-dejeuner')._id, name: 'Menu Petit-dejeuner', price: 9.9, qty: 1, notes: 'Latte, jus orange' },
                { product: p('Espresso')._id,            name: 'Espresso',            price: 2.5, qty: 1, notes: '' },
            ],
            subtotal: 12.4,
            totalPrice: 17.4,
            paymentMethod: 'CASH',
            status: 'EN_PREPARATION',
            assignedTo: null,
            statusHistory: [
                { status: 'EN_ATTENTE',     timestamp: new Date(now - mins(45)), actorName: 'Systeme',             actor: null },
                { status: 'EN_PREPARATION', timestamp: new Date(now - mins(30)), actorName: 'Hedi Administrateur', actor: adminId },
            ],
        },
        // ── 7 · EN_ATTENTE invité (10 min) ────────
        {
            orderCode: 'CS-S1T2U3',
            customer: null,
            customerName: 'Tarek Mansouri',
            customerPhone: '+21629001122',
            customerEmail: 'tarek.m@gmail.com',
            deliveryType: 'LIVRAISON',
            address: '3 Rue de la Liberte, Akouda 4022',
            deliveryFee: 5,
            items: [
                { product: p('Espresso')._id,         name: 'Espresso',         price: 2.5, qty: 2, notes: 'Tres serre' },
                { product: p('Croissant beurre')._id, name: 'Croissant beurre', price: 2.5, qty: 3, notes: '' },
            ],
            subtotal: 12.5,
            totalPrice: 17.5,
            paymentMethod: 'CASH',
            status: 'EN_ATTENTE',
            assignedTo: null,
            statusHistory: [
                { status: 'EN_ATTENTE', timestamp: new Date(now - mins(10)), actorName: 'Systeme', actor: null },
            ],
        },
        // ── 8 · EN_ATTENTE retrait (3 min) ────────
        {
            orderCode: 'CS-V4W5X6',
            customer: c(6)._id,
            customerName: c(6).name,
            customerPhone: c(6).phone,
            customerEmail: c(6).email,
            deliveryType: 'RETRAIT',
            address: '',
            deliveryFee: 0,
            items: [
                { product: p('Matcha Latte Glace')._id, name: 'Matcha Latte Glace', price: 6.0, qty: 1, notes: '' },
                { product: p('Pain au chocolat')._id,   name: 'Pain au chocolat',   price: 3.0, qty: 2, notes: 'Chauds svp' },
            ],
            subtotal: 12.0,
            totalPrice: 12.0,
            paymentMethod: 'CASH',
            status: 'EN_ATTENTE',
            assignedTo: null,
            statusHistory: [
                { status: 'EN_ATTENTE', timestamp: new Date(now - mins(3)), actorName: 'Systeme', actor: null },
            ],
        },
        // ── 9 · LIVREE paiement online (7 jours) ──
        {
            orderCode: 'CS-Y7Z8A9',
            customer: c(7)._id,
            customerName: c(7).name,
            customerPhone: c(7).phone,
            customerEmail: c(7).email,
            deliveryType: 'LIVRAISON',
            address: '19 Rue Farhat Hached, Sousse 4000',
            deliveryFee: 5,
            items: [
                { product: p('Frappuccino Caramel')._id, name: 'Frappuccino Caramel', price: 6.5, qty: 3, notes: '' },
                { product: p('Cheesecake Fraises')._id,  name: 'Cheesecake Fraises',  price: 5.5, qty: 2, notes: '' },
            ],
            subtotal: 30.5,
            totalPrice: 35.5,
            paymentMethod: 'ONLINE',
            status: 'LIVREE',
            assignedTo: l(3)._id,
            deliveredAt: ago(7),
            statusHistory: [
                { status: 'EN_ATTENTE',     timestamp: ago(7),           actorName: 'Systeme',             actor: null },
                { status: 'EN_PREPARATION', timestamp: ago(7, mins(10)), actorName: 'Hedi Administrateur', actor: adminId },
                { status: 'EN_LIVRAISON',   timestamp: ago(7, mins(35)), actorName: 'Mariem Troudi',       actor: l(3)._id },
                { status: 'LIVREE',         timestamp: ago(7, mins(65)), actorName: 'Mariem Troudi',       actor: l(3)._id },
            ],
        },
        // ── 10 · LIVREE (10 jours) ─────────────────
        {
            orderCode: 'CS-B1C2D3',
            customer: c(8)._id,
            customerName: c(8).name,
            customerPhone: c(8).phone,
            customerEmail: c(8).email,
            deliveryType: 'LIVRAISON',
            address: '56 Avenue Mohamed V, Sousse 4000',
            deliveryFee: 5,
            items: [
                { product: p('Americano')._id,        name: 'Americano',        price: 3.0, qty: 2, notes: 'Bien fort' },
                { product: p('Sandwich Club Poulet')._id, name: 'Sandwich Club Poulet', price: 6.5, qty: 1, notes: '' },
            ],
            subtotal: 12.5,
            totalPrice: 17.5,
            paymentMethod: 'CASH',
            status: 'LIVREE',
            assignedTo: l(1)._id,
            deliveredAt: ago(10),
            statusHistory: [
                { status: 'EN_ATTENTE',     timestamp: ago(10),           actorName: 'Systeme',             actor: null },
                { status: 'EN_PREPARATION', timestamp: ago(10, mins(12)), actorName: 'Hedi Administrateur', actor: adminId },
                { status: 'EN_LIVRAISON',   timestamp: ago(10, mins(30)), actorName: 'Sami Bouazizi',       actor: l(1)._id },
                { status: 'LIVREE',         timestamp: ago(10, mins(55)), actorName: 'Sami Bouazizi',       actor: l(1)._id },
            ],
        },
    ];
}

// ─────────────────────────────────────────────
// 5. REVIEWS
// ─────────────────────────────────────────────
function buildReviews(users, products) {
    const clients = users.filter(u => u.role === 'CUSTOMER' && u.isVerified);
    const p = (name) => products.find(x => x.name === name);

    return [
        { product: p('Cappuccino')._id,          customer: clients[0]._id, customerName: clients[0].name, rating: 5, comment: `Le meilleur cappuccino de Sousse ! La mousse est parfaite. Je commande tous les matins.` },
        { product: p('Cappuccino')._id,          customer: clients[1]._id, customerName: clients[1].name, rating: 4, comment: `Tres bon cafe, bien servi et chaud a la livraison.` },
        { product: p('Cappuccino')._id,          customer: clients[2]._id, customerName: clients[2].name, rating: 5, comment: `Excellent ! Le rapport qualite/prix est imbattable. Je recommande vivement.` },

        { product: p('Cafe Latte')._id,          customer: clients[0]._id, customerName: clients[0].name, rating: 5, comment: `Mon cafe prefere pour le matin. Doux, cremeux et bien dose.` },
        { product: p('Cafe Latte')._id,          customer: clients[3]._id, customerName: clients[3].name, rating: 4, comment: `Tres bien, j'apprecie l'option lait d'avoine. Je commande regulierement.` },

        { product: p('Cold Brew')._id,           customer: clients[1]._id, customerName: clients[1].name, rating: 5, comment: `En ete, c'est la revelation ! Tres doux, sans amertume. Infuse 12h c'est la difference.` },
        { product: p('Cold Brew')._id,           customer: clients[4]._id, customerName: clients[4].name, rating: 4, comment: `Tres bon cold brew, rafraichissant et de qualite. Livre bien froid.` },

        { product: p('Frappuccino Caramel')._id, customer: clients[2]._id, customerName: clients[2].name, rating: 5, comment: `Une merveille ! Exactement sucre comme il faut, la chantilly est genereuse.` },
        { product: p('Frappuccino Caramel')._id, customer: clients[3]._id, customerName: clients[3].name, rating: 3, comment: `Bon gout mais un peu trop sucre pour moi. La qualite du cafe est bonne.` },

        { product: p('Croissant beurre')._id,   customer: clients[0]._id, customerName: clients[0].name, rating: 5, comment: `Croissant artisanal comme chez le boulanger. Croustillant et beurre a souhait.` },
        { product: p('Croissant beurre')._id,   customer: clients[1]._id, customerName: clients[1].name, rating: 4, comment: `Tres bon, bien frais. Parfait pour accompagner un cafe le matin.` },
        { product: p('Croissant beurre')._id,   customer: clients[5]._id, customerName: clients[5].name, rating: 5, comment: `Le croissant est incroyable, fondant a l'interieur. Qualite exceptionnelle !` },

        { product: p('Brownie Chocolat Noir')._id, customer: clients[2]._id, customerName: clients[2].name, rating: 5, comment: `Le brownie est a tomber. Dense, fondant et tres chocolate. Commande 3 fois cette semaine !` },
        { product: p('Brownie Chocolat Noir')._id, customer: clients[3]._id, customerName: clients[3].name, rating: 4, comment: `Excellent brownie, livre a temperature parfaite. Legerement coulant au centre.` },

        { product: p('Toast Avocat Oeuf')._id,  customer: clients[1]._id, customerName: clients[1].name, rating: 5, comment: `Sain, delicieux et bien presente meme a la livraison. L'oeuf poche etait parfait.` },
        { product: p('Toast Avocat Oeuf')._id,  customer: clients[6]._id, customerName: clients[6].name, rating: 4, comment: `Tres bon toast. L'avocat etait bien mur et assaisonne. Pain au levain de qualite.` },

        { product: p('Menu Petit-dejeuner')._id, customer: clients[0]._id, customerName: clients[0].name, rating: 5, comment: `La formule parfaite pour commencer la journee. Tout est inclus et de qualite.` },
        { product: p('Menu Petit-dejeuner')._id, customer: clients[7]._id, customerName: clients[7].name, rating: 4, comment: `Tres bien, livraison rapide et tout etait chaud. Je recommande le latte.` },

        { product: p('Espresso')._id,           customer: clients[3]._id, customerName: clients[3].name, rating: 5, comment: `Espresso serre et intense, exactement comme je l'aime. Arrive chaud, parfait !` },
        { product: p('Espresso')._id,           customer: clients[6]._id, customerName: clients[6].name, rating: 4, comment: `Bon espresso. Pour le prix, c'est vraiment excellent.` },

        { product: p('Matcha Latte Glace')._id, customer: clients[1]._id, customerName: clients[1].name, rating: 4, comment: `Bonne qualite de matcha, gout authentique. Pas trop sucre, juste comme il faut.` },

        { product: p('Cheesecake Fraises')._id, customer: clients[2]._id, customerName: clients[2].name, rating: 5, comment: `Le cheesecake est divin ! La base de speculoos est croustillante et le coulis genereux.` },
        { product: p('Cheesecake Fraises')._id, customer: clients[7]._id, customerName: clients[7].name, rating: 4, comment: `Tres bon dessert, bien frais. La portion est genereuse pour le prix.` },
    ];
}

// ─────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────
async function seed() {
    console.log('\n  ☕  Hedy\'s Coffee — Database Seeder\n' + '─'.repeat(48));
    console.log('  Cible : 1 admin · 5 livreurs · 10 clients · 20 produits');
    console.log('─'.repeat(48));

    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅  Connected to MongoDB');

    if (RESET) {
        console.log('\n⚠️   --reset: clearing all collections...');
        await Promise.all([
            Review.deleteMany({}),
            Order.deleteMany({}),
            Product.deleteMany({}),
            Category.deleteMany({}),
            User.deleteMany({}),
        ]);
        console.log('🗑️   Done.\n');
    }

    // Users
    console.log('👤  Seeding users...');
    const insertedUsers = [];
    for (const u of USERS_RAW) {
        let user = await User.findOne({ email: u.email });
        if (user) {
            console.log(`    ↩  [${u.role.padEnd(8)}] ${u.email}`);
        } else {
            user = await User.create(u);
            console.log(`    ✅  [${user.role.padEnd(8)}] ${user.name}`);
        }
        insertedUsers.push(user);
    }

    // Categories
    console.log('\n📂  Seeding categories...');
    const catMap = {};
    for (const c of CATEGORIES_RAW) {
        let cat = await Category.findOne({ slug: c.slug });
        if (!cat) { cat = await Category.create(c); console.log(`    ✅  ${cat.name}`); }
        else { console.log(`    ↩  ${cat.name}`); }
        catMap[c.slug] = cat._id;
    }

    // Products
    console.log('\n☕  Seeding products...');
    const insertedProducts = [];
    for (const pd of buildProducts(catMap)) {
        let prod = await Product.findOne({ name: pd.name });
        if (!prod) {
            prod = await Product.create(pd);
            console.log(`    ✅  ${prod.name} — ${prod.price} TND`);
        } else {
            console.log(`    ↩  ${prod.name}`);
        }
        insertedProducts.push(prod);
    }

    // Orders
    console.log('\n📦  Seeding orders...');
    const admin = insertedUsers.find(u => u.role === 'ADMIN');
    for (const o of buildOrders(insertedUsers, insertedProducts, admin._id)) {
        const exists = await Order.findOne({ orderCode: o.orderCode });
        if (!exists) {
            await Order.create(o);
            console.log(`    ✅  ${o.orderCode}  ${o.status.padEnd(14)}  ${o.totalPrice.toFixed(1)} TND`);
        } else {
            console.log(`    ↩  ${o.orderCode}`);
        }
    }

    // Reviews
    console.log('\n⭐  Seeding reviews...');
    let added = 0;
    for (const r of buildReviews(insertedUsers, insertedProducts)) {
        const exists = await Review.findOne({ product: r.product, customer: r.customer });
        if (!exists) { await Review.create(r); added++; }
    }
    console.log(`    ✅  ${added} reviews inserted.`);

    // Summary
    const adminCount    = await User.countDocuments({ role: 'ADMIN' });
    const livreurCount  = await User.countDocuments({ role: 'DELIVERY' });
    const clientCount   = await User.countDocuments({ role: 'CUSTOMER' });
    const productCount  = await Product.countDocuments();
    const orderCount    = await Order.countDocuments();
    const reviewCount   = await Review.countDocuments();

    console.log('\n' + '─'.repeat(48));
    console.log('🎉  Seed completed!\n');
    console.log(`  Admins      : ${adminCount}`);
    console.log(`  Livreurs    : ${livreurCount}`);
    console.log(`  Clients     : ${clientCount}`);
    console.log(`  Products    : ${productCount}`);
    console.log(`  Orders      : ${orderCount}`);
    console.log(`  Reviews     : ${reviewCount}`);
    console.log('\n  ┌──────────────────────────────────────────────────┐');
    console.log('  │  CREDENTIALS                                      │');
    console.log('  ├──────────────────────────────────────────────────┤');
    console.log('  │  ADMIN    admin@hedyscoffee.com   /  Admin@1234   │');
    console.log('  │  LIVREUR  aymen.livreur@...       /  Livreur@1234 │');
    console.log('  │  CLIENT   fatma@gmail.com          /  Client@1234  │');
    console.log('  └──────────────────────────────────────────────────┘\n');

    process.exit(0);
}

seed().catch((err) => {
    console.error('\n❌  Seed error:', err.message);
    process.exit(1);
});
