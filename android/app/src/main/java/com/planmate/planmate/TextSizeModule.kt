package com.planmate.planmate

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** 설정의 "글자 크기". 고른 값을 저장하고 앱 화면을 새로 불러온다. */
class TextSizeModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  private val app
    get() = reactApplicationContext.applicationContext as MainApplication

  override fun getName() = "TextSize"

  override fun getConstants(): Map<String, Any> =
      mapOf("current" to app.textSize, "phoneScale" to app.phoneTextScale().toDouble())

  @ReactMethod
  fun setTextSize(size: String) {
    val activity = reactApplicationContext.currentActivity as? MainActivity
    reactApplicationContext.runOnUiQueueThread {
      app.saveTextSize(size)
      activity?.reloadForTextScale()
    }
  }
}
