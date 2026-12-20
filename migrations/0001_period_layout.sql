-- The previous seed stored a static timeline from the original event catalog.
-- Published event lists now come from the CMS on each request. Remove only the
-- recognizable seed-generated timeline, preserving all editorial changes.
UPDATE entities
SET draft = json_remove(draft, '$.blocks[2]', '$.blocks[1]'),
    published = json_remove(published, '$.blocks[2]', '$.blocks[1]'),
    updated = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE kind = 'periods' AND customized = 0 AND draft = published
  AND NOT EXISTS (SELECT 1 FROM revisions WHERE entity_id = entities.id)
  AND json_array_length(json_extract(draft, '$.blocks')) = 3
  AND json_extract(draft, '$.blocks[1].type') = 'heading'
  AND json_extract(draft, '$.blocks[1].text') = 'Các dấu mốc'
  AND json_extract(draft, '$.blocks[2].type') = 'timeline';

UPDATE entities
SET draft = json_set(draft, '$.title', 'Thời dựng nước và Bắc thuộc', '$.headline', 'Thời dựng nước và Bắc thuộc', '$.meta', 'Từ thời cổ đại đến 938', '$.summary', 'Từ những nhà nước đầu tiên đến chiến thắng Bạch Đằng năm 938, mở ra thời kỳ độc lập tự chủ.', '$.blocks[0].text', 'Từ những nhà nước đầu tiên đến chiến thắng Bạch Đằng năm 938, mở ra thời kỳ độc lập tự chủ.'),
    published = json_set(published, '$.title', 'Thời dựng nước và Bắc thuộc', '$.headline', 'Thời dựng nước và Bắc thuộc', '$.meta', 'Từ thời cổ đại đến 938', '$.summary', 'Từ những nhà nước đầu tiên đến chiến thắng Bạch Đằng năm 938, mở ra thời kỳ độc lập tự chủ.', '$.blocks[0].text', 'Từ những nhà nước đầu tiên đến chiến thắng Bạch Đằng năm 938, mở ra thời kỳ độc lập tự chủ.'),
    updated = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE legacy_key = 'periods:co-dai' AND customized = 0 AND draft = published
  AND NOT EXISTS (SELECT 1 FROM revisions WHERE entity_id = entities.id)
  AND json_extract(draft, '$.title') = 'Thời dựng nước';

UPDATE entities
SET draft = json_set(draft, '$.meta', '1945–1975', '$.summary', 'Những nơi gắn với Cách mạng tháng Tám, ngày Độc lập, kháng chiến và thống nhất đất nước.', '$.blocks[0].text', 'Những nơi gắn với Cách mạng tháng Tám, ngày Độc lập, kháng chiến và thống nhất đất nước.'),
    published = json_set(published, '$.meta', '1945–1975', '$.summary', 'Những nơi gắn với Cách mạng tháng Tám, ngày Độc lập, kháng chiến và thống nhất đất nước.', '$.blocks[0].text', 'Những nơi gắn với Cách mạng tháng Tám, ngày Độc lập, kháng chiến và thống nhất đất nước.'),
    updated = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE legacy_key = 'periods:doc-lap' AND customized = 0 AND draft = published
  AND NOT EXISTS (SELECT 1 FROM revisions WHERE entity_id = entities.id)
  AND json_extract(draft, '$.meta') = '1945–1954';

INSERT OR IGNORE INTO metadata VALUES('period-layout-v1');
