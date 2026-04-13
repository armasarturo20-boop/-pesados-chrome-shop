import os

with open('index.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

banner_start = -1
banner_end = -1
search_start = -1
filters_end = -1

for i, line in enumerate(lines):
    if '<!-- ══ HOW TO BUY BANNER ══ -->' in line: banner_start = i
    if '<div class="search-hero fade-in">' in line and banner_end == -1: banner_end = i - 2
    if '<!-- ══ SEARCH BAR ══ -->' in line: search_start = i
    if '<!-- ══ PRODUCTS GRID ══ -->' in line: filters_end = i - 1

if banner_start != -1 and search_start != -1:
    banner = lines[banner_start:banner_end+1]
    search_and_filters = lines[search_start:filters_end+1]
    
    new_lines = lines[:banner_start] + search_and_filters + ['\n'] + banner + lines[filters_end+1:]
    
    with open('index.html', 'w', encoding='utf-8') as f:
        f.writelines(new_lines)
    print('Reordered index.html successfully')
else:
    print('Failed to locate sections', banner_start, search_start)
