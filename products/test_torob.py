from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import jwt
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from django.test import TestCase, override_settings
from django.urls import reverse

from categories.models import Category
from .models import Product


@override_settings(TOROB_PRODUCT_API_HOST='api.example.test', ALLOWED_HOSTS=['api.example.test', 'testserver'],
                   SITE_URL='https://shop.example.test', TOROB_PRODUCT_MEDIA_ORIGIN='https://media.example.test',
                   CURRENCY='IRR')
class TorobProductsTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(name='نشیمن', slug='living')
        cls.product = Product.objects.create(
            category=cls.category, title='میز آبی', slug='میز-آبی', sku='blue', short_description='چوبی',
            price=20000, discount_price=15000, stock=2, main_image='products/blue.jpg',
            variant_group='table', variant_color='آبی', variant_size='کوچک',
        )
        cls.hidden = Product.objects.create(
            category=cls.category, title='پنهان', slug='hidden', sku='hidden', price=20000, is_active=False,
        )

    def setUp(self):
        self.key = Ed25519PrivateKey.generate()
        key = patch('products.torob.PUBLIC_KEY', self.key.public_key())
        key.start()
        self.addCleanup(key.stop)

    def post(self, body, *, version='1', token_claims=None, host='api.example.test', signing_key=None):
        now = datetime.now(timezone.utc)
        claims = {'aud': 'api.example.test', 'nbf': now - timedelta(seconds=10), 'exp': now + timedelta(seconds=60)}
        claims.update(token_claims or {})
        token = jwt.encode(claims, signing_key or self.key, algorithm='EdDSA', headers={'v': 1})
        return self.client.post(reverse('torob-products'), body, content_type='application/json', HTTP_HOST=host,
                                HTTP_X_TOROB_TOKEN=token, HTTP_X_TOROB_TOKEN_VERSION=version)

    def test_signature_audience_temporal_claims_and_version(self):
        now = datetime.now(timezone.utc)
        for kwargs in ({'version': '2'}, {'token_claims': {'aud': 'other.test'}},
                       {'token_claims': {'exp': now - timedelta(seconds=2)}},
                       {'token_claims': {'nbf': now + timedelta(seconds=15)}}, {'host': 'testserver'},
                       {'signing_key': Ed25519PrivateKey.generate()}):
            with self.subTest(kwargs=kwargs):
                self.assertEqual(self.post({'page': 1, 'sort': 'date_added_desc'}, **kwargs).status_code, 401)

    def test_prices_images_variants_and_lookups(self):
        response = self.post({'page': 1, 'sort': 'date_added_desc'})
        self.assertEqual(response.status_code, 200)
        self.assertIn('no-store', response['Cache-Control'])
        self.assertEqual(response.json()['api_version'], 'torob_api_v3')
        product, = response.json()['products']
        self.assertEqual((product['current_price'], product['old_price']), (1500, 2000))
        self.assertEqual(product['product_group_id'], 'table')
        self.assertEqual(product['spec'], {'color': 'آبی', 'size': 'کوچک'})
        self.assertEqual(product['image_links'], ['https://media.example.test/media/products/blue.jpg'])
        self.assertEqual(self.post({'page_urls': [product['page_url']]}).json()['products'], [product])
        self.assertEqual(self.post({'page_uniques': [str(self.hidden.pk)]}).json()['products'], [])
        self.product.stock = 0
        self.product.save(update_fields=['stock', 'updated_at'])
        updated, = self.post({'page_uniques': [str(self.product.pk)]}).json()['products']
        self.assertFalse(updated['availability'])
        self.assertEqual(updated['current_price'], 0)

    def test_cursor_pagination_and_bad_bodies(self):
        Product.objects.bulk_create([
            Product(title=f'Product {i}', slug=f'product-{i}', category=self.category, price=20000, sku=f'sku-{i}')
            for i in range(100)
        ])
        first = self.post({'sort': 'product_id_desc'}).json()
        self.assertEqual(len(first['products']), 100)
        self.assertIsInstance(first['next_cursor'], str)
        last = self.post({'sort': 'product_id_desc', 'cursor': first['next_cursor']}).json()
        self.assertEqual([row['page_unique'] for row in last['products']], [str(self.product.pk)])
        self.assertIsNone(last['next_cursor'])
        for body in ({}, {'page': True, 'sort': 'date_added_desc'}, {'page_urls': []}, {'sort': 'product_id_desc', 'limit': 100}):
            self.assertEqual(self.post(body).status_code, 400)
