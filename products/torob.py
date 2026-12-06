"""Torob Product API v3. The signing key belongs to Torob."""
import re
from decimal import ROUND_HALF_UP
from urllib.parse import unquote, urljoin, urlsplit

import jwt
from django.conf import settings
from django.core.paginator import Paginator
from django.http import JsonResponse
from django.utils.cache import add_never_cache_headers
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.exceptions import ParseError, UnsupportedMediaType
from rest_framework.parsers import JSONParser
from rest_framework.views import APIView

from seo.services import clean_text, product_url
from .selectors import visible_products

PUBLIC_KEY = """-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAt6Mu4T0pBORY11W+QeM35UsmLO3vsf+6yKpFDEImFk0=
-----END PUBLIC KEY-----"""
PAGE_SIZE = 100
SORTS = {
    'date_added_desc': ('-created_at', '-pk'),
    'date_updated_desc': ('-updated_at', '-pk'),
    'product_id_desc': ('-pk',),
}


def valid_token(request):
    token = request.headers.get('X-Torob-Token', '')
    if not token or request.get_host() != settings.TOROB_PRODUCT_API_HOST or request.headers.get('X-Torob-Token-Version') != '1':
        return False
    try:
        jwt.decode(token, PUBLIC_KEY, algorithms=['EdDSA'], audience=settings.TOROB_PRODUCT_API_HOST,
                   options={'require': ['aud', 'exp', 'nbf'], 'strict_aud': True})
        return jwt.get_unverified_header(token).get('v') == 1
    except (jwt.PyJWTError, TypeError, ValueError, OverflowError):
        return False


def positive_id(value):
    return (isinstance(value, str) and re.fullmatch(r'[1-9][0-9]{0,18}', value)
            and int(value) <= 9223372036854775807)


def product_slug(value):
    try:
        url = urlsplit(value)
    except ValueError:
        return None
    if (url.scheme, url.netloc) != ('https', urlsplit(settings.SITE_URL).netloc) or url.query or url.fragment:
        return None
    prefix = '/products/'
    if url.path.startswith(prefix):
        slug = unquote(url.path[len(prefix):])
        if slug and '/' not in slug and len(slug) <= 220:
            return slug
    return None


def toman(amount):
    if settings.CURRENCY == 'IRR':
        amount /= 10
    rounded = int(amount.to_integral_value(rounding=ROUND_HALF_UP))
    return max(1, rounded) if amount > 0 else 0


def serialize(product):
    fields = [product.main_image, *(entry.image for entry in product.gallery.all())]
    images = list(dict.fromkeys(urljoin(settings.TOROB_PRODUCT_MEDIA_ORIGIN + '/', field.url)
                               for field in fields if field))
    result = {
        'page_unique': str(product.pk), 'page_url': product_url(product),
        'title': product.title, 'category_name': product.category.name,
        'current_price': toman(product.effective_price) if product.in_stock else 0,
        'availability': product.in_stock,
        'image_links': [url for url in images if url.startswith('https://') and len(url) <= 1000],
        'short_desc': clean_text(product.short_description or product.description, 500),
        'spec': {key: value for key, value in [('color', product.variant_color), ('size', product.variant_size)] if value},
        'date_added': product.created_at.isoformat(), 'date_updated': product.updated_at.isoformat(),
    }
    if product.variant_group:
        result['product_group_id'] = product.variant_group
    if product.in_stock and product.discount_price is not None:
        original = toman(product.price)
        if original > result['current_price']:
            result['old_price'] = original
    return result


def catalog(data):
    if not isinstance(data, dict):
        raise ValueError('Expected a JSON object')
    keys = set(data)
    products = visible_products().select_related('category').prefetch_related('gallery')
    if keys in ({'page_urls'}, {'page_uniques'}):
        key = next(iter(keys))
        values = data[key]
        if not isinstance(values, list) or not 1 <= len(values) <= PAGE_SIZE or not all(
            isinstance(value, str) and 0 < len(value) <= (1500 if key == 'page_urls' else 200) for value in values
        ):
            raise ValueError('Expected a non-empty list of product identifiers')
        if key == 'page_urls':
            rows = products.filter(slug__in=[slug for value in values if (slug := product_slug(value))])
        else:
            rows = products.filter(pk__in=[int(value) for value in values if positive_id(value)])
        rows = list(rows.order_by('pk'))
        return {'current_page': 1, 'total': len(rows), 'max_pages': 1}, rows

    sort = data.get('sort')
    if not isinstance(sort, str) or sort not in SORTS:
        raise ValueError('Invalid or missing sort parameter')
    if keys == {'sort', 'page'} and type(data['page']) is int and data['page'] >= 1:
        paginator = Paginator(products.order_by(*SORTS[sort]), PAGE_SIZE)
        page = data['page']
        rows = paginator.page(page).object_list if page <= paginator.num_pages else []
        return {'current_page': page, 'total': paginator.count, 'max_pages': paginator.num_pages}, rows
    if sort == 'product_id_desc' and keys in ({'sort'}, {'sort', 'cursor'}):
        if 'cursor' in data:
            if not positive_id(data['cursor']):
                raise ValueError('Invalid cursor')
            products = products.filter(pk__lt=int(data['cursor']))
        rows = list(products.order_by('-pk')[:PAGE_SIZE + 1])
        cursor = str(rows[PAGE_SIZE - 1].pk) if len(rows) > PAGE_SIZE else None
        return {'total': None, 'max_pages': None, 'next_cursor': cursor}, rows[:PAGE_SIZE]
    raise ValueError('Invalid pagination parameters')


class TorobProducts(APIView):
    authentication_classes = []
    permission_classes = []
    parser_classes = [JSONParser]
    throttle_classes = []

    def finalize_response(self, request, response, *args, **kwargs):
        add_never_cache_headers(response)
        return super().finalize_response(request, response, *args, **kwargs)

    @extend_schema(
        description='Synchronize the public catalog using the Torob Product API v3 contract.',
        parameters=[OpenApiParameter(name, str, OpenApiParameter.HEADER, required=True)
                    for name in ('X-Torob-Token', 'X-Torob-Token-Version')],
        request=OpenApiTypes.OBJECT,
        responses={200: OpenApiTypes.OBJECT, 400: OpenApiTypes.OBJECT, 401: OpenApiTypes.OBJECT,
                   404: OpenApiTypes.OBJECT, 503: OpenApiTypes.OBJECT},
    )
    def post(self, request):
        if not settings.TOROB_PRODUCT_API_HOST:
            return JsonResponse({'error': 'Product API is disabled'}, status=404)
        if not valid_token(request):
            return JsonResponse({'error': 'Invalid Torob token'}, status=401)
        if urlsplit(settings.SITE_URL).scheme != 'https' or settings.CURRENCY not in {'IRR', 'IRT'}:
            return JsonResponse({'error': 'Product API configuration is invalid'}, status=503)
        try:
            pagination, products = catalog(request.data)
        except ValueError as error:
            return JsonResponse({'error': str(error)}, status=400)
        except (ParseError, UnsupportedMediaType):
            return JsonResponse({'error': 'Expected a valid JSON body'}, status=400)
        return JsonResponse({'api_version': 'torob_api_v3', **pagination,
                             'products': [serialize(product) for product in products]})
