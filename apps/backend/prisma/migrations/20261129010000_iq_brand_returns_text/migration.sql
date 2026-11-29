-- Цэс дэх брэндийн нэр: IQMeet → IQ Brand (slug "iqmeet" хэвээр — холбоосууд эвдрэхгүй)
UPDATE "Brand" SET "name" = 'IQ Brand' WHERE "slug" = 'iqmeet' AND "name" = 'IQMeet';

-- Footer-ийн буцаалтын бичвэр (админаас хадгалсан тохиргоонд ч)
UPDATE "SiteSetting"
SET "value" = replace(
      replace("value"::text, '"7 хоногт буцаалт"', '"7 хоногийн буцаалт"'),
      '"Ашиглаагүй бараагаа шалтгаангүй буцаана."',
      '"Хэрэглээгүй бараагаа буцааж, мөнгөө авна."'
    )::jsonb
WHERE "key" = 'footer';
