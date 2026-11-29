package com.kasiroffline

import android.Manifest
import android.bluetooth.BluetoothManager
import android.content.pm.PackageManager
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.UUID

class EpposPrinterModule(context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  override fun getName(): String = "EpposPrinter"

  @ReactMethod
  fun print(text: String, promise: Promise) {
    Thread {
      try {
        val manager = reactApplicationContext.getSystemService(BluetoothManager::class.java)
        val adapter = manager?.adapter ?: throw Exception("Bluetooth tidak tersedia")
        if (!hasConnectPermission()) throw Exception("Izin Bluetooth belum diberikan")
        val device = adapter.bondedDevices.firstOrNull {
          val name = it.name.orEmpty().uppercase()
          name.contains("EPPOS") || name.contains("EP807")
        } ?: throw Exception("Pasangkan printer EPPOS dari Pengaturan Bluetooth Android")

        adapter.cancelDiscovery()
        val socket = device.createRfcommSocketToServiceRecord(
          UUID.fromString("00001101-0000-1000-8000-00805F9B34FB"),
        )
        socket.use {
          it.connect()
          it.outputStream.use { output ->
            output.write(byteArrayOf(0x1B, 0x40))
            output.write(text.toByteArray(Charsets.UTF_8))
            output.write(byteArrayOf(0x0A, 0x0A, 0x1D, 0x56, 0x00))
            output.flush()
          }
        }
        promise.resolve(null)
      } catch (error: Exception) {
        promise.reject("PRINTER_ERROR", error.message, error)
      }
    }.start()
  }

  @ReactMethod
  fun status(promise: Promise) {
    try {
      val manager = reactApplicationContext.getSystemService(BluetoothManager::class.java)
      val adapter = manager?.adapter
      if (adapter == null || !hasConnectPermission()) {
        promise.resolve(Arguments.createMap().apply { putBoolean("available", false) })
        return
      }
      val device = adapter.bondedDevices.firstOrNull {
        val name = it.name.orEmpty().uppercase()
        name.contains("EPPOS") || name.contains("EP807")
      }
      promise.resolve(Arguments.createMap().apply {
        putBoolean("available", device != null)
        putString("pairedName", device?.name)
      })
    } catch (error: Exception) {
      promise.reject("PRINTER_STATUS_ERROR", error.message, error)
    }
  }

  private fun hasConnectPermission(): Boolean =
      android.os.Build.VERSION.SDK_INT < 31 ||
          reactApplicationContext.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) ==
              PackageManager.PERMISSION_GRANTED
}
