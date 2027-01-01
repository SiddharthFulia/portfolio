# python limit.py <MB for each program> <MB for all together> <program> [what it gets …]
#
# Windows only. Starts a program inside a job that Windows itself watches: neither it nor
# anything it starts can take more memory than that. An allocation above it fails, as it
# would on a full machine, so a wrong solution that grows without end ends with a clean
# "too much memory" and takes nothing from the other programs of this PC. When the program
# ends, or whoever started this one, all that is still running in the job ends with it.
import ctypes
import os
import subprocess
import sys
from ctypes import wintypes as w

kernel = ctypes.WinDLL("kernel32", use_last_error=True)


class Basic(ctypes.Structure):
    _fields_ = [("process_time", ctypes.c_int64), ("job_time", ctypes.c_int64), ("flags", w.DWORD), ("least", ctypes.c_size_t), ("most", ctypes.c_size_t), ("processes", w.DWORD), ("affinity", ctypes.c_size_t), ("priority", w.DWORD), ("scheduling", w.DWORD)]


class Limits(ctypes.Structure):
    _fields_ = [("basic", Basic), ("io", ctypes.c_uint64 * 6), ("each", ctypes.c_size_t), ("all", ctypes.c_size_t), ("peak_each", ctypes.c_size_t), ("peak_all", ctypes.c_size_t)]


kernel.CreateJobObjectW.restype = kernel.GetCurrentProcess.restype = kernel.OpenProcess.restype = w.HANDLE
kernel.CreateJobObjectW.argtypes = [ctypes.c_void_p, w.LPCWSTR]
kernel.SetInformationJobObject.argtypes = [w.HANDLE, ctypes.c_int, ctypes.c_void_p, w.DWORD]
kernel.QueryInformationJobObject.argtypes = [w.HANDLE, ctypes.c_int, ctypes.c_void_p, w.DWORD, ctypes.c_void_p]
kernel.AssignProcessToJobObject.argtypes = [w.HANDLE, w.HANDLE]
kernel.OpenProcess.argtypes = [w.DWORD, w.BOOL, w.DWORD]
kernel.WaitForMultipleObjects.argtypes = [w.DWORD, ctypes.c_void_p, w.BOOL, w.DWORD]

PROCESS_MEMORY, JOB_MEMORY, NO_DIALOG, ENDS_WITH_JOB = 0x100, 0x200, 0x400, 0x2000
EXTENDED, SYNCHRONIZE, FOREVER = 9, 0x100000, 0xFFFFFFFF
MB = 1024 * 1024


def limit(each, together):
    job = kernel.CreateJobObjectW(None, None)
    limits = Limits()
    limits.basic.flags = PROCESS_MEMORY | JOB_MEMORY | NO_DIALOG | ENDS_WITH_JOB
    limits.each, limits.all = each * MB, together * MB
    if not job or not kernel.SetInformationJobObject(job, EXTENDED, ctypes.byref(limits), ctypes.sizeof(limits)) or not kernel.AssignProcessToJobObject(job, kernel.GetCurrentProcess()):
        sys.exit(f"limit.py: Windows gives no job, error {ctypes.get_last_error()}. Nothing was started.")
    return job


def main():
    each, together, *command = int(sys.argv[1]), int(sys.argv[2]), *sys.argv[3:]
    boss = kernel.OpenProcess(SYNCHRONIZE, False, os.getppid())
    job = limit(each, together)
    child = subprocess.Popen(command)
    handles = [int(child._handle)] + ([boss] if boss else [])
    kernel.WaitForMultipleObjects(len(handles), (w.HANDLE * len(handles))(*handles), False, FOREVER)
    code = child.poll()
    if code is None:  # whoever asked is gone: the job ends with this program, and everything in it
        sys.exit(130)
    if "--peak" in command:
        now = Limits()
        kernel.QueryInformationJobObject(job, EXTENDED, ctypes.byref(now), ctypes.sizeof(now), None)
        print(f"most memory: {now.peak_each // MB} MB in one program, {now.peak_all // MB} MB together", file=sys.stderr)
    os._exit(code & 0xFF if 0 <= code < 256 else 1)


main()
