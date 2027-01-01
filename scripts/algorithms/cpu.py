# Tells how much of the processor's time a program has had: a line with its number comes in, its milliseconds go out.
# For cpu.mjs, on Windows. Node cannot ask for the time of another program itself.
import ctypes
import sys
from ctypes import wintypes

kernel, known = ctypes.WinDLL("kernel32", use_last_error=True), {}
kernel.OpenProcess.restype = wintypes.HANDLE
kernel.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
kernel.GetProcessTimes.argtypes = [wintypes.HANDLE] + [ctypes.POINTER(wintypes.FILETIME)] * 4

for line in sys.stdin:
    number, times = int(line), [wintypes.FILETIME() for _ in range(4)]
    # Once opened it can be asked even after its end, and the number cannot go to another program meanwhile.
    if number not in known:
        known[number] = kernel.OpenProcess(0x1000, False, number)
    if known[number] and kernel.GetProcessTimes(known[number], *map(ctypes.byref, times)):
        print(round(sum((t.dwHighDateTime << 32) + t.dwLowDateTime for t in times[2:]) / 1e4), flush=True)
    else:
        print("?", flush=True)
