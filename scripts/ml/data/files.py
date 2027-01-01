# Writes the files that test-files.mjs reads, each with a CSV of what Python itself reads in it: python -I files.py <folder> <kind>
# Needs numpy, pandas, openpyxl, xlsxwriter and pyarrow. Prints one line of JSON for each file: { what, file, like, notes, refused, asked }
import csv
import datetime as dt
import io
import json
import math
import os
import sys

import numpy as np
import pandas as pd

OUT, KIND = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
COUNT = 0
path = lambda name: os.path.join(OUT, name)


def cell(v):
    """A value as our table writes it: dates as ISO to the second, times of day as hours, a gap as nothing."""
    if v is None or v is pd.NaT or v is pd.NA:
        return ''
    if isinstance(v, (bool, np.bool_)):
        return 'true' if v else 'false'
    if isinstance(v, (np.integer, int)):
        return str(int(v))
    if isinstance(v, np.float32) and np.isfinite(v):
        return str(v)          # as few digits as tell it from its neighbours
    if isinstance(v, (np.floating, float)):
        v = float(v)
        return '' if math.isnan(v) else ('1e999' if v > 0 else '-1e999') if math.isinf(v) else repr(v)
    if isinstance(v, dt.datetime):
        v = pd.Timestamp(v)
        v = (v.tz_convert('UTC').tz_localize(None) if v.tzinfo else v)
        v = v.round('s') if KIND == 'xlsx' else v.floor('s')
        return f'{v.year:04d}-{v.month:02d}-{v.day:02d}' + ('' if (v.hour, v.minute, v.second) == (0, 0, 0) else f' {v.hour:02d}:{v.minute:02d}:{v.second:02d}')
    if isinstance(v, dt.date):
        return v.isoformat()
    if isinstance(v, dt.time):
        return repr((v.hour * 3600 + v.minute * 60 + v.second + v.microsecond / 1e6) / 3600)
    if isinstance(v, dt.timedelta):
        return repr(round(v.total_seconds(), 6) / 3600)
    return str(v)


def note(what, file, rows=None, notes=None, refused=None, asked=None):
    """rows: the names first, then the values. refused: the word that the friendly sentence has to hold."""
    global COUNT
    like, COUNT = None, COUNT + 1
    if rows is not None:
        like = f'{COUNT}.{file}.like.csv'
        with open(path(like), 'w', encoding='utf-8', newline='') as f:
            csv.writer(f, lineterminator='\n').writerows([[cell(v) for v in r] for r in rows])
    print(json.dumps({'what': what, 'file': file, 'like': like, 'notes': notes, 'refused': refused, 'asked': asked or {}}))


def framed(df):
    return [list(df.columns), *df.astype(object).where(df.notna(), None).values.tolist()]


def excel():
    import openpyxl
    import xlsxwriter
    from openpyxl.utils.escape import unescape
    from openpyxl.worksheet.formula import ArrayFormula

    def grid(file, sheet=None, width=True):
        """What openpyxl reads, without empty rows and without the empty columns on the left."""
        book = openpyxl.load_workbook(path(file), data_only=True)
        ws = book[sheet] if sheet else book.worksheets[0]
        rows = [[None if c.data_type == 'e' or c.value == '' else c.value for c in r] for r in ws.iter_rows()]
        rows = [r for r in rows if any(v is not None for v in r)]
        left = min(next(j for j, v in enumerate(r) if v is not None) for r in rows)
        return [[unescape(v).strip() if isinstance(v, str) else v for v in r[left:]] for r in rows]

    def xw(file, fill, **options):
        book = xlsxwriter.Workbook(path(file), options)
        fill(book)
        book.close()

    def op(file, fill):
        book = openpyxl.Workbook()
        fill(book, book.active)
        book.save(path(file))

    r = np.random.default_rng(1)
    n = 3000
    mixed = pd.DataFrame({
        'number': r.normal(0, 1, n), 'whole': r.integers(-9, 10**9, n), 'tiny': r.normal(0, 1e-12, n), 'place': r.choice(['Pune', 'Oslo', 'São Paulo', '東京', 'a, "b"', 'two\nlines'], n),
        'yes': r.random(n) < 0.5, 'day': pd.Timestamp('1999-12-25') + pd.to_timedelta(r.integers(0, 9999, n), unit='D'), 'when': pd.Timestamp('2020-01-01') + pd.to_timedelta(r.integers(0, 10**8, n), unit='s'),
        'text': [f'word {k} & <{k % 7}>' for k in range(n)], 'gaps': np.where(r.random(n) < 0.3, np.nan, r.normal(0, 1, n)), 'none': [None] * n,
    })
    mixed.to_excel(path('pandas.xlsx'), index=False)
    note('pandas, all kinds of columns', 'pandas.xlsx', grid('pandas.xlsx'))
    mixed.to_excel(path('pandas-xw.xlsx'), index=False, engine='xlsxwriter', sheet_name='One & only')
    note('pandas with the other writer', 'pandas-xw.xlsx', grid('pandas-xw.xlsx'))
    mixed.head(50).to_excel(path('index.xlsx'))
    note('pandas with its index', 'index.xlsx', grid('index.xlsx'))

    def dates(wb, ws):
        ws.append(['day', 'stamp', 'clock', 'span', 'first', 'money', 'share', 'quoted', 'month', 'plain'])
        for k in range(40):
            ws.append([dt.datetime(1900, 1, 1) + dt.timedelta(days=2 * k), dt.datetime(2024, 2, 27, 23, 59, 58) + dt.timedelta(seconds=7919 * k), dt.time(k % 24, (7 * k) % 60, k), dt.timedelta(hours=7 * k, minutes=k), 1 + k, 12.5 * k, k / 7, k + 0.25, 44000 + 31 * k, k])
            row = ws.max_row
            for col, form in [(1, 'yyyy-mm-dd'), (2, 'dd/mm/yyyy hh:mm:ss'), (3, 'h:mm AM/PM'), (4, '[h]:mm'), (5, 'd. mmmm yyyy'), (6, '[$€-407] #,##0.00;[Red]-[$€-407] #,##0.00'), (7, '0.00%'), (8, '0.0" days \\d"'), (9, '[$-409]mmm\\-yy;@'), (10, '"Day" 0')]:
                ws.cell(row, col).number_format = form
    op('dates.xlsx', dates)
    note('dates from 1900 on, times, spans, and formats that only look like dates', 'dates.xlsx', grid('dates.xlsx'), ['hours'])

    def dates4(wb, ws):
        wb.epoch = openpyxl.utils.datetime.CALENDAR_MAC_1904
        ws.append(['day', 'x'])
        for k in range(30):
            ws.append([dt.datetime(1904, 1, 2, 12) + dt.timedelta(days=997 * k), k * k])
    op('dates1904.xlsx', dates4)
    note('a workbook that counts from 1904', 'dates1904.xlsx', grid('dates1904.xlsx'))

    def old(wb, ws):
        ws.append(['day', 'x'])
        for k in range(30):
            ws.append([f'{1850 + k}-03-0{1 + k % 9}', k * k + 0.5])
    op('before1900.xlsx', old)
    note('dates before 1900, which Excel keeps as text', 'before1900.xlsx', grid('before1900.xlsx'))

    def formulas(b):
        ws, day = b.add_worksheet(), b.add_format({'num_format': 'yyyy-mm-dd'})
        ws.write_row(0, 0, ['a', 'twice', 'word', 'flag', 'wrong', 'when', 'blank'])
        for k in range(1, 60):
            ws.write(k, 0, k)
            ws.write_formula(k, 1, f'=A{k + 1}*2', None, 2 * k)
            ws.write_formula(k, 2, f'=IF(A{k + 1}>3,"big","small")', None, 'big' if k > 3 else 'small')
            ws.write_formula(k, 3, f'=A{k + 1}>30', None, k > 30)
            ws.write_formula(k, 4, '=1/0', None, '#DIV/0!' if k % 3 else k)
            ws.write_formula(k, 5, '=TODAY()', day, 45000 + k)
            ws.write_formula(k, 6, '=""', None, '')
    xw('formulas.xlsx', formulas)
    note('formulas by the results that were kept', 'formulas.xlsx', grid('formulas.xlsx'), ['40 cells hold an error of Excel'])

    def bare(wb, ws):
        ws.append(['a', 'b', 'c'])
        for k in range(20):
            ws.append([k, k * 1.5, f'=A{k + 2}*2'])
        ws['C5'] = ArrayFormula('C5', '=A5*2')
    op('bare.xlsx', bare)
    note('formulas without results', 'bare.xlsx', grid('bare.xlsx'), ['^20 formulas were saved without a result'])

    def sheets(wb, ws):
        ws.title = 'Hidden one'
        ws.append(['no', 'never'])
        ws.sheet_state = 'hidden'
        a, b = wb.create_sheet('Empty'), wb.create_sheet('Sales & more')
        for t in (b, wb.create_sheet('Third')):
            t.append(['k', 'v', t.title[:1]])
            for k in range(25):
                t.append([k, k * 0.1, 'xyz'[k % 3]])
        wb.active = 2
        deep = wb.create_sheet('Deep')
        deep.sheet_state = 'veryHidden'
        deep.append(['a', 'b'])
        deep.append([1, 2])
    op('sheets.xlsx', sheets)
    note('the first sheet that is not hidden and not empty', 'sheets.xlsx', grid('sheets.xlsx', 'Sales & more'), ['^There are 5 sheets in this workbook, 2 of them hidden. This is "Sales & more".$'])
    note('another sheet', 'sheets.xlsx', grid('sheets.xlsx', 'Third'), ['This is "Third"'], asked={'part': 'Third'})
    note('a hidden sheet', 'sheets.xlsx', grid('sheets.xlsx', 'Deep'), ['This is "Deep"'], asked={'part': 'Deep'})
    note('an empty sheet', 'sheets.xlsx', refused='nothing in the sheet "Empty"', asked={'part': 'Empty'})

    def chart(b):
        ws = b.add_chartsheet('Picture')
        c = b.add_chart({'type': 'line'})
        d = b.add_worksheet('Data')
        d.write_row(0, 0, ['a', 'b'])
        for k in range(1, 20):
            d.write_row(k, 0, [k, k * k])
        c.add_series({'values': '=Data!$B$2:$B$20'})
        ws.set_chart(c)
    xw('chart.xlsx', chart)
    note('a sheet that is only a chart comes first', 'chart.xlsx', grid('chart.xlsx', 'Data'))

    def merged(wb, ws):
        ws.append(['Report of the year'])
        ws.append([])
        ws.append(['shop', 'item', 'count', 'price'])
        for k in range(30):
            ws.append([f'shop {k // 3}' if k % 3 == 0 else None, f'item {k}', k, k / 3])
        for k in range(0, 30, 3):
            ws.merge_cells(start_row=4 + k, end_row=6 + k, start_column=1, end_column=1)
        ws.merge_cells('A1:D1')
        for k in (7, 8, 9):
            ws.row_dimensions[k].hidden = True
    op('merged.xlsx', merged)
    note('merged cells, a title, hidden rows', 'merged.xlsx', grid('merged.xlsx')[1:], ['^11 areas of merged cells', '^3 hidden rows are read too', '^1 row above the table is left out', '^1 row without any value'])

    def moved(wb, ws):
        for k in range(1500):
            for j, v in enumerate(['a', 'b', 'c'] if k == 0 else [k, k / 8, 'pqr'[k % 3]]):
                ws.cell(8 + k, 4 + j).value = v
        ws.cell(1400, 2).value = 'a remark'
    op('moved.xlsx', moved)
    note('a table that does not begin in the corner', 'moved.xlsx', [row[2:] for row in grid('moved.xlsx')], ['^1 cell to the left of the table is left out'])

    def sparse(wb, ws):
        ws.append(['a', 'b', 'c', 'd'])
        for k in range(2500):
            ws.append([k, k / 2 if k % 2 else None, None, 'x' if k % 5 == 0 else None])
        ws.cell(2400, 7).value = 5
    op('sparse.xlsx', sparse)
    note('rows that end early, and one that goes on', 'sparse.xlsx', grid('sparse.xlsx'))

    def odd(b):
        ws, bold = b.add_worksheet(), b.add_format({'bold': True})
        ws.write_row(0, 0, ['rich', 'inline', 'number as text', 'spaces'])
        for k in range(1, 30):
            ws.write_rich_string(k, 0, 'a ', bold, f'b{k % 4}', ' c & d')
            ws.write_string(k, 1, ['😀, ja', 'say "hi"', 'x\ty', 'a\r\nb', 'x_y &amp; <b>', "=1+1"][k % 6])
            ws.write_string(k, 2, f'{k}.50')
            ws.write_string(k, 3, f'  s{k} ')
    xw('odd.xlsx', odd)
    note('texts with pieces in bold, line ends, quotes and signs', 'odd.xlsx', grid('odd.xlsx'))
    xw('inline.xlsx', odd, constant_memory=True)
    note('the same with the texts inside of the cells', 'inline.xlsx', grid('inline.xlsx'))

    op('one-column.xlsx', lambda wb, ws: [ws.append([v]) for v in ['size', 1, 2.5, None, 4]])
    note('one column', 'one-column.xlsx', [['size'], [1], [2.5], [4]], ['1 row without any value'])
    op('one-row.xlsx', lambda wb, ws: [ws.append(v) for v in [['a', 'b'], [1, 2]]])
    note('one row', 'one-row.xlsx', grid('one-row.xlsx'))
    op('no-rows.xlsx', lambda wb, ws: ws.append(['alpha', 'beta']))
    note('names and no rows', 'no-rows.xlsx', refused='no rows under them')
    op('empty.xlsx', lambda wb, ws: None)
    note('an empty workbook', 'empty.xlsx', refused='nothing in this workbook')
    many = pd.DataFrame(r.integers(0, 99, (30, 1000)), columns=[f'c{j}' for j in range(1000)])
    many.to_excel(path('columns.xlsx'), index=False)
    note('1,000 columns', 'columns.xlsx', framed(many))
    many['one more'] = 1
    many.to_excel(path('columns1.xlsx'), index=False)
    note('1,001 columns', 'columns1.xlsx', refused='more than 1,000 columns')
    large = pd.DataFrame({'id': [2**53 + 2 * k for k in range(20)], 'x': [1.7976931348623157e308, -5e-324, 1 / 3, 0.1 + 0.2, 123456789.123456789] * 4, 'inf': [np.inf, -np.inf, np.nan, 1, 2] * 4})
    large.to_excel(path('large.xlsx'), index=False, inf_rep='1e999')
    note('numbers at the limits', 'large.xlsx', grid('large.xlsx'))


def parquet():
    import decimal
    import uuid

    import pyarrow as pa
    import pyarrow.parquet as pq

    r = np.random.default_rng(2)
    n = 5000
    gap = r.random(n) < 0.1
    holes = lambda list_: [None if g else v for v, g in zip(list_, gap)]
    words = [['Pune', 'Oslo', 'São Paulo', '東京', 'a, "b"', 'two\nlines', ''][k] for k in r.integers(0, 7, n)]
    days = [dt.date(1970, 1, 1) + dt.timedelta(days=int(k)) for k in r.integers(-40000, 40000, n)]
    stamps = [dt.datetime(1960, 1, 1) + dt.timedelta(microseconds=int(k)) for k in r.integers(0, 3 * 10**15, n)]
    big = r.integers(-2**63, 2**63, n, dtype='int64')
    table = pa.table({
        'double': r.normal(0, 1, n), 'float': r.normal(0, 1, n).astype('float32'), 'half': pa.array(r.normal(0, 1, n).astype('float16')), 'gaps': pa.array(holes(r.normal(0, 1, n))),
        'i8': r.integers(-128, 128, n).astype('int8'), 'i16': r.integers(-2**15, 2**15, n).astype('int16'), 'i32': r.integers(-2**31, 2**31, n).astype('int32'), 'i64': big, 'small64': pa.array(holes(r.integers(-99, 99, n).tolist()), pa.int64()),
        'u8': r.integers(0, 256, n).astype('uint8'), 'u16': r.integers(0, 2**16, n).astype('uint16'), 'u32': r.integers(0, 2**32, n).astype('uint32'), 'u64': r.integers(0, 2**64, n, dtype='uint64'),
        'yes': r.random(n) < 0.5, 'yes with gaps': pa.array(holes((r.random(n) < 0.2).tolist())), 'word': words, 'word with gaps': pa.array(holes(words)), 'text': [f'word {k} ' * (k % 5) for k in range(n)], 'large text': pa.array([f'käse {k}' for k in range(n)], pa.large_string()),
        'class': pa.array(words).dictionary_encode(), 'bytes': pa.array([w.encode() for w in words], pa.binary()), 'day': days, 'day64': pa.array(days, pa.date64()),
        's': pa.array([s.replace(microsecond=0) for s in stamps], pa.timestamp('s')), 'ms': pa.array([s.replace(microsecond=s.microsecond // 1000 * 1000) for s in stamps], pa.timestamp('ms')), 'us': pa.array(holes(stamps), pa.timestamp('us')), 'ns': pa.array(stamps, pa.timestamp('ns')),
        'zone': pa.array([s.replace(tzinfo=dt.timezone(dt.timedelta(hours=5, minutes=30))) for s in stamps], pa.timestamp('us', 'Asia/Kolkata')),
        'clock': pa.array([dt.time(k % 24, k % 60, k % 59) for k in range(n)], pa.time32('ms')), 'clock64': pa.array([dt.time(k % 24, k % 60, k % 59) for k in range(n)], pa.time64('us')),
        'money': pa.array([decimal.Decimal(int(k)) / 100 for k in r.integers(-10**6, 10**6, n)], pa.decimal128(9, 2)), 'money18': pa.array([decimal.Decimal(int(k)).scaleb(-5) for k in r.integers(-10**17, 10**17, n)], pa.decimal128(18, 5)),
        'money38': pa.array(holes([decimal.Decimal(int(k)).scaleb(-3) * 10**9 for k in r.integers(-10**17, 10**17, n)]), pa.decimal128(38, 3)), 'none': pa.nulls(n), 'id': pa.array([uuid.UUID(int=k * 10**30).bytes for k in range(n)], pa.uuid()),
        'limits': [[np.nan, np.inf, -np.inf, 1e-320, 1.7976931348623157e308, -0.0, 0.1 + 0.2][k % 7] for k in range(n)],
    })

    def grid(file):
        t = pq.read_table(path(file))
        rows = []
        for name, col in zip(t.column_names, t.columns):
            kind = col.type
            if pa.types.is_timestamp(kind):
                # to the second without a detour over floats
                whole = col.cast(pa.timestamp('ns')).cast(pa.int64()).to_pylist() if kind.unit != 's' else [v if v is None else v * 10**9 for v in col.cast(pa.int64()).to_pylist()]
                values = [None if v is None else dt.datetime(1970, 1, 1) + dt.timedelta(seconds=v // 10**9) for v in whole]
            else:
                values = col.to_pylist()
            if pa.types.is_float32(kind):
                values = [None if v is None else np.float32(v) for v in values]
            rows.append([name, *[v.decode() if isinstance(v, bytes) else format(v, 'f') if isinstance(v, decimal.Decimal) else v for v in values]])
        return [list(row) for row in zip(*rows)]

    def write(what, file, t=table, notes=None, rows=None, **options):
        pq.write_table(t, path(file), **options)
        note(what, file, rows or grid(file), notes)

    write('every kind of column, as pandas writes it', 'all.parquet', notes=['hours'])
    write('without dictionaries, pages of the second form', 'plain2.parquet', notes=['hours'], use_dictionary=False, data_page_version='2.0', compression='zstd', row_group_size=777)
    write('the oldest form, with small pages and check sums', 'old.parquet', notes=['hours'], version='1.0', compression='gzip', data_page_size=900, write_page_checksum=True, t=table.drop_columns(['half']))
    write('not packed', 'none.parquet', notes=['hours'], compression='none', row_group_size=1000, dictionary_pagesize_limit=500)
    write('packed with LZ4', 'lz4.parquet', notes=['hours'], compression='lz4', use_dictionary=['word'])
    write('packed with Brotli', 'brotli.parquet', compression='brotli', t=table.select(['double', 'word']))
    for v in ('1.0', '2.0'):
        ints = table.select(['i32', 'i64', 'small64', 'u32', 'u64', 'day', 'us'])
        write(f'whole numbers as differences, pages {v}', f'delta{v}.parquet', ints, use_dictionary=False, column_encoding='DELTA_BINARY_PACKED', data_page_version=v)
        write(f'bytes split into streams, pages {v}', f'split{v}.parquet', table.select(['double', 'float', 'gaps', 'i32', 'i64', 'money38', 'half']), use_dictionary=False, column_encoding='BYTE_STREAM_SPLIT', data_page_version=v, compression='zstd')
        text = table.select(['word', 'word with gaps', 'text'])
        write(f'texts as lengths, pages {v}', f'length{v}.parquet', text, use_dictionary=False, column_encoding='DELTA_LENGTH_BYTE_ARRAY', data_page_version=v)
        write(f'texts as what they share, pages {v}', f'prefix{v}.parquet', text, use_dictionary=False, column_encoding='DELTA_BYTE_ARRAY', data_page_version=v)
        write(f'true and false in runs, pages {v}', f'runs{v}.parquet', table.select(['yes', 'yes with gaps']), use_dictionary=False, column_encoding='RLE', data_page_version=v)
    steps = pa.table({'rising': np.arange(10**6, 10**6 + n), 'far': np.cumsum(r.integers(-2**40, 2**40, n)), 'same': np.full(n, 7)})
    write('steps that are all alike', 'steps.parquet', steps, use_dictionary=False, column_encoding='DELTA_BINARY_PACKED')
    write('dates as Spark and Impala wrote them', 'int96.parquet', table.select(['ms', 'us', 'double']), use_deprecated_int96_timestamps=True)
    write('a row of each group after the other', 'groups.parquet', table.select(['double', 'word', 'yes']).slice(0, 300), row_group_size=1)
    write('long texts in large pages', 'long.parquet', pa.table({'a': ['x' * 90000, 'y' * 5, None] * 30, 'b': list(range(90))}))

    nested = pa.table({'a': range(50), 'place': [{'lat': k / 7, 'lon': None if k % 5 == 0 else k, 'in': {'city': f'c{k % 3}'}} if k % 4 else None for k in range(50)], 'list': [[1, 2]] * 50, 'map': pa.array([[('k', 1)]] * 50, pa.map_(pa.string(), pa.int64())), 'raw': [b'\x00\xff\x01'] * 50, 'fixed': pa.array([b'ab\x00'] * 50, pa.binary(3))})
    rows = [['a', 'place.lat', 'place.lon', 'place.in.city'], *[[k, *((k / 7, None if k % 5 == 0 else k, f'c{k % 3}') if k % 4 else (None, None, None))] for k in range(50)]]
    write('columns in columns, lists and raw bytes', 'nested.parquet', nested, ['^3 columns hold lists and are left out', '^2 columns hold raw bytes and are left out'], rows)
    df = pd.DataFrame({'x': r.normal(0, 1, 40), 'c': pd.Categorical(r.choice(['u', 'v'], 40)), 'when': pd.date_range('2020', periods=40, freq='h', tz='Europe/Berlin')}, index=pd.Index([f'k{i}' for i in range(40)]))
    df.to_parquet(path('index.parquet'))
    note('pandas with an index of words', 'index.parquet', grid('index.parquet'))
    write('one column with gaps', 'column.parquet', pa.table({'size': [1.5, None, 3.0, 4.0]}), ['^1 row without any value is left out'], [['size'], [1.5], [3.0], [4.0]])
    write('one row', 'row.parquet', table.select(['double', 'word', 'us']).slice(3, 1))
    pq.write_table(table.slice(0, 0), path('no-rows.parquet'))
    note('no rows', 'no-rows.parquet', refused='no rows')
    # one wrong bit in the middle of the numbers: nothing but the sum of the page can tell
    pq.write_table(table.select(['double']), path('wrong.parquet'), compression='none', use_dictionary=False, write_page_checksum=True)
    with open(path('wrong.parquet'), 'r+b') as f:
        f.seek(9000)
        b = f.read(1)[0]
        f.seek(9000)
        f.write(bytes([b ^ 1]))
    note('a wrong bit in a page with a check sum', 'wrong.parquet', refused='damaged or not complete')
    many = pa.table({f'c{j}': r.integers(0, 99, 30) for j in range(1001)})
    write('1,000 columns', 'columns.parquet', many.select(range(1000)))
    pq.write_table(many, path('columns1.parquet'))
    note('1,001 columns', 'columns1.parquet', refused='more than 1,000 columns')
    pq.write_table(pa.table({'a': [[1], [2]]}), path('lists.parquet'))
    note('nothing but lists', 'lists.parquet', refused='only lists or raw bytes')
    data = open(path('all.parquet'), 'rb').read()
    for k, part in enumerate([data[:len(data) // 2], data[:-1], data[:4], data[:40] + data[9000:]]):
        open(path(f'cut{k}.parquet'), 'wb').write(part)
        note(f'cut, {k}', f'cut{k}.parquet', refused='damaged or not complete')
    open(path('locked.parquet'), 'wb').write(b'PARE' + data[4:-4] + b'PARE')
    note('encrypted', 'locked.parquet', refused='encrypted')


def numpy():
    r = np.random.default_rng(3)
    base = r.normal(0, 50, (700, 3))
    head = lambda a: [[f'column {j + 1}' for j in range(a.shape[1])], *([list(row) for row in a] if a.dtype.kind == 'f' else a.tolist())]

    def one(what, file, a, rows=None, notes=None, version=None):
        with open(path(file), 'wb') as f:
            np.lib.format.write_array(f, a, version=version)
        back = np.load(path(file))
        back = back.reshape(len(back), -1)
        note(what, file, rows or head(back), notes or (['columns are numbered'] if back.shape[1] > 1 and a.dtype.names is None else None))

    for order in '<>':
        side = 'little' if order == '<' else 'big'
        for kind in ['f2', 'f4', 'f8', 'i2', 'i4', 'i8', 'u2', 'u4', 'u8']:
            a = base.astype(order + kind) if kind[0] != 'u' else np.abs(base).astype(order + kind)
            one(f'{kind}, {side} end first', f'{side}-{kind}.npy', a)
        one(f'columns first, {side} end first', f'{side}-turned.npy', np.asfortranarray(base.astype(order + 'f8')))
    for kind in ['i1', 'u1', 'b1']:
        one(kind, f'{kind}.npy', (base.astype('int64') % 2).astype(kind) if kind == 'b1' else base.astype('int64').astype(kind))
    one('whole numbers at the limits', 'limits.npy', np.array([[-2**63, 2**63 - 1], [2**53, -2**53 - 1], [1, 0]]))
    one('and without a sign', 'limits-u.npy', np.array([[2**64 - 1, 2**53 + 1], [1, 0], [5, 2**63]], dtype='u8'))
    one('NaN and infinity', 'nan.npy', np.array([[np.nan, 1], [np.inf, 2], [-np.inf, 3], [5e-324, 1.7976931348623157e308]]))
    one('one dimension', 'line.npy', base[:, 0])
    one('one row', 'row.npy', base[:1])
    one('head of the second and third form', 'second.npy', base, version=(2, 0))
    one('the third', 'third.npy', base, version=(3, 0))
    one('pictures: three dimensions', 'cube.npy', r.integers(0, 256, (90, 8, 9), dtype='u1'), notes=['3 dimensions, 90 × 8 × 9', 'columns are numbered'])
    one('three dimensions, the first one fastest', 'cube-turned.npy', np.asfortranarray(r.integers(0, 256, (40, 5, 6))), notes=['3 dimensions'])
    words = np.array([['Pune', 'Oslo'], ['São Paulo', '東京'], ['a, "b"', '😀']] * 20)
    one('texts', 'words.npy', words)
    one('texts, big end first', 'words-big.npy', words.astype('>U9'))
    one('texts as bytes', 'bytes.npy', np.array([[b'ab', b'c'], [b'ef', b'g,h']] * 9), [['column 1', 'column 2'], *[['ab', 'c'], ['ef', 'g,h']] * 9])
    for unit, step in [('D', 97), ('s', 9999991), ('ms', 10**9 + 7), ('ns', 10**15 + 1), ('M', 5), ('Y', 1), ('h', 1234), ('W', 3)]:
        a = (np.arange(-20, 60) * step).astype(f'M8[{unit}]')
        a[7] = np.datetime64('NaT', unit)
        seconds = [None if np.isnat(v) else dt.datetime(1970, 1, 1) + dt.timedelta(seconds=int(v.astype('M8[s]').astype('i8'))) for v in a]
        one(f'dates, {unit}', f'dates-{unit}.npy', np.stack([a, a[::-1]], 1), [['column 1', 'column 2'], *zip(seconds, seconds[::-1])])
    spans = np.array([90, 5400, 86400], 'm8[s]')
    one('spans of time', 'spans.npy', np.stack([spans, spans], 1), [['column 1', 'column 2'], [0.025, 0.025], [1.5, 1.5], [24, 24]], ['read as hours'])
    named = np.zeros(50, dtype=[('size', '<f4'), ('name', 'U5'), ('at', '>i2', (2,)), ('in', [('x', 'u1'), ('y', '<f8')])])
    named['size'], named['name'], named['at'], named['in']['x'], named['in']['y'] = base[:50, 0], 'ab', np.arange(100).reshape(50, 2), 7, base[:50, 1]
    one('an array with names', 'named.npy', named, [['size', 'name', 'at.1', 'at.2', 'in.x', 'in.y'], *[[np.float32(a), b, c[0], c[1], d[0], d[1]] for a, b, c, d in named.tolist()]])
    one('with room between the columns', 'padded.npy', np.array([(1, 2.5), (3, 4.5)], dtype=np.dtype([('a', 'u1'), ('b', 'f8')], align=True)), [['a', 'b'], [1, 2.5], [3, 4.5]])
    one('1,000 columns', 'wide.npy', r.integers(0, 99, (20, 1000)))

    for what, file, a, word in [('1,001 columns', 'wide1.npy', np.zeros((3, 1001)), '1,001 columns'), ('no rows', 'none.npy', np.zeros((0, 4)), 'no rows'), ('no columns', 'nothing.npy', np.zeros((4, 0)), 'no values'), ('a single value', 'single.npy', np.array(5.0), 'single value'),
                                ('complex numbers', 'complex.npy', base.astype('c16'), 'complex numbers'), ('large pictures', 'large.npy', np.zeros((4, 64, 64, 3)), '4 × 64 × 64 × 3')]:
        np.save(path(file), a)
        note(what, file, refused=word)
    np.save(path('objects.npy'), np.array([1, 'a', None], dtype=object), allow_pickle=True)
    note('objects of Python', 'objects.npy', refused='objects of Python')
    data = open(path('little-f8.npy'), 'rb').read()
    open(path('cut.npy'), 'wb').write(data[:-9])
    note('cut off', 'cut.npy', refused='damaged or not complete')

    y = (base[:, 0] > 0).astype('i8')
    both = [['X 1', 'X 2', 'X 3', 'y'], *[[*a, b] for a, b in zip(base.tolist(), y.tolist())]]
    for file, save in [('both.npz', np.savez), ('both-packed.npz', np.savez_compressed)]:
        save(path(file), X=base, y=y)
        note('X and y', file, both, ['^The 2 arrays with 700 rows stand side by side here: "X", "y"'])
        note('y alone', file, [['column 1'], *[[v] for v in y.tolist()]], ['^There are 2 arrays in this file. This is "y"'], asked={'part': 'y'})
    np.savez_compressed(path('one.npz'), np.asfortranarray(base))
    note('one array in an npz', 'one.npz', head(base), ['columns are numbered'])
    np.savez(path('parts.npz'), x_train=base[:500].reshape(500, 3, 1), y_train=y[:500], x_test=base[500:], y_test=y[500:], names=np.array('about'), log=np.array([{}], dtype=object))
    note('parts to learn from and to test with', 'parts.npz', [['x_train 1', 'x_train 2', 'x_train 3', 'y_train'], *both[1:501]], ['500 rows', '^2 arrays are no table and left out: "names", "log"'])
    note('the other part', 'parts.npz', [['x_test 1', 'x_test 2', 'x_test 3', 'y_test'], *both[501:]], ['200 rows'], asked={'part': 'x_test + y_test'})


def texts():
    r = np.random.default_rng(4)
    n = 2500
    flat = pd.DataFrame({
        'size': r.normal(0, 100, n), 'count': r.integers(-9, 10**12, n), 'city': r.choice(['Pune', 'São Paulo', '東京', 'a, "b"', 'two\nlines', ' \\ / \u2028 ', '😀 {[', '}]'], n), 'yes': r.random(n) < 0.5,
        'text': [f'{v:.3f}' for v in r.normal(0, 9, n)], 'id': r.integers(2**60, 2**62, n), 'day': pd.date_range('2019-12-30', periods=n).strftime('%Y-%m-%d')})
    flat.loc[3:9, 'size'] = np.nan
    flat.loc[20:25, 'city'] = None

    def rows(list_of, names=None):
        names = names or list(dict.fromkeys(k for o in list_of for k in o))
        return [names, *[[o.get(k) if isinstance(o.get(k), (int, float, bool, type(None))) else str(o.get(k)).strip() for k in names] for o in list_of]]

    def one(what, file, text, table, notes=None, encoding='utf-8', **more):
        with open(path(file), 'wb') as f:
            f.write(text.encode(encoding))
        note(what, file, table, notes, **more)

    # every form that pandas writes
    whole = json.loads(flat.to_json(orient='records'))
    for what, more in [('records', {}), ('records, indented', {'indent': 2}), ('records, all letters as they are', {'force_ascii': False}), ('lines', {'lines': True})]:
        one(f'pandas, {what}', f'{what.split(",")[0]}{len(more)}{"b" if "force_ascii" in more else ""}.{"jsonl" if "lines" in more else "json"}', flat.to_json(orient='records', **more), rows(whole))
    for orient in ['columns', 'split', 'values']:
        text = flat.to_json(orient=orient)
        one(f'pandas, {orient}', f'{orient}.json', text, rows(whole) if orient != 'values' else [[f'column {i + 1}' for i in range(7)], *rows(whole)[1:]])
    one('pandas, index', 'index.json', flat.to_json(orient='index'), [['key', *flat.columns], *[[i, *r] for i, r in enumerate(rows(whole)[1:])]])
    one('pandas, table', 'table.json', flat.assign(id=1).to_json(orient='table', index=False), rows([{**o, 'id': 1} for o in whole]), ['^There are 2 tables in this file. This is "data"'])
    named = flat.iloc[:40, :4].set_axis([f'p{i}' for i in range(40)])
    one('columns with names of the rows', 'named.json', named.to_json(), rows(json.loads(named.to_json(orient='records'))))
    one('rows with names', 'named-rows.json', named.to_json(orient='index'), [['key', *named.columns], *[[k, *o.values()] for k, o in json.loads(named.to_json(orient='index')).items()]])
    few = pd.DataFrame(r.normal(0, 1, (3, 6)), columns=list('abcdef'))
    one('more columns than rows', 'few.json', few.to_json(), rows(json.loads(few.to_json(orient='records'))))
    for lines in (False, True):
        one(f'pandas with numbers as Python has them{", lines" if lines else ""}', f'python{lines}.json', '\n'.join(json.dumps(o) for o in whole) if lines else json.dumps(whole), rows(whole))
    odd = [{'v': v, 'w': i} for i, v in enumerate([math.nan, math.inf, -math.inf, 0.1, 1 / 3, 5e-324, 1.7976931348623157e308, -0.0, 1e22, 2**53 + 1, 2**63 - 1, -2**63, 2**64, 123456789012345])]
    one('NaN, infinity and long numbers', 'odd.json', json.dumps(odd), rows(odd))

    # objects in objects, as pandas.json_normalize makes them flat
    def dense(v):
        return json.dumps(v, separators=(',', ':'), ensure_ascii=False) if isinstance(v, (list, dict)) else v
    def normal(list_of):
        d = pd.json_normalize(list_of)
        return rows([{k: dense(v) for k, v in o.items()} for o in d.astype(object).where(d.map(lambda v: isinstance(v, (list, dict)) or v == v), None).to_dict('records')], list(d.columns))
    nested = [{'id': i, 'at': {'city': str(c), 'geo': {'lat': float(a), 'lon': float(b)}}, 'tags': ['x', 'y"z'][:i % 3], 'price': {'eur': i * 2} if i % 5 else None} for i, (c, a, b) in enumerate(zip(r.choice(['Pune', 'Oslo'], 300), r.normal(0, 50, 300), r.normal(0, 90, 300)))]
    names = ['id', 'at.city', 'at.geo.lat', 'at.geo.lon', 'tags', 'price.eur']
    flatter = lambda list_of: [names, *[[o['id'], o['at']['city'], o['at']['geo']['lat'], o['at']['geo']['lon'], dense(o['tags']), (o['price'] or {}).get('eur')] for o in list_of]]
    for file, text in [('nested.json', json.dumps(nested)), ('nested.jsonl', '\n'.join(map(json.dumps, nested)) + '\n'), ('api.json', json.dumps({'status': 'ok', 'page': {'number': 1, 'of': 9}, 'errors': [], 'result': {'took': 3, 'items': nested, 'facets': [{'name': 'Pune', 'n': 3}]}}, indent=1))]:
        one(f'objects in objects, {file}', file, text, flatter(nested), ['"result.items"'] if 'api' in file else None)
    one('the other table in it', 'api.json', open(path('api.json')).read(), [['name', 'n'], ['Pune', 3]], ['There are 2 tables in this file. This is "result.facets"'], asked={'part': 'result.facets'})
    geo = {'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [i, 2 * i]}, 'properties': {'mag': i / 10, 'place': f'p{i % 4}'}} for i in range(60)]}
    one('GeoJSON', 'places.geojson', json.dumps(geo), normal(geo['features']))

    # other letters and line ends
    for encoding in ['utf-8-sig', 'utf-16', 'utf-16-be', 'utf-16-le', 'latin-1']:
        small = [{'name': 'José', 'n': i} for i in range(50)]
        one(f'JSON in {encoding}', f'{encoding}.json', json.dumps(small, ensure_ascii=False), rows(small), ['Windows-1252'] if encoding == 'latin-1' else None, encoding)
    late = [{'name': 'Jose', 'n': i} for i in range(9000)] + [{'name': 'José', 'n': 1}]
    one('a letter of Windows-1252 far behind', 'late.json', json.dumps(late, ensure_ascii=False), rows(late), ['Windows-1252'], 'latin-1')
    one('lines with the line ends of Windows', 'crlf.jsonl', '\r\n'.join(map(json.dumps, nested[:50])) + '\r\n\r\n', flatter(nested[:50]))
    wide = [{f'c{j}': int(v) for j, v in enumerate(row)} for row in r.integers(0, 99, (30, 1000))]
    one('1,000 columns', 'wide.json', json.dumps(wide), rows(wide))
    one('1,000 columns, each a list', 'wide-columns.json', pd.DataFrame(wide).to_json(), rows(wide))


{'xlsx': excel, 'parquet': parquet, 'npy': numpy, 'json': texts}[KIND]()
