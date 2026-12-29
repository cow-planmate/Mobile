package com.planmate.planmate

import android.os.Bundle
import android.view.View
import android.view.WindowManager
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.ReactApplication
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  private var lastKeyboardHeight = 0

  override fun getMainComponentName(): String = "Mobile"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    WindowCompat.setDecorFitsSystemWindows(window, false)
    shrinkForKeyboard()
  }

  /**
   * 화면 끝까지 그리는 창은 adjustResize여도 자판이 떴을 때 줄어들지 않는다.
   * 자판 높이만큼 아래를 비워 입력칸이 가려지지 않게 한다.
   * SoftInputMode로 adjustNothing을 켠 화면은 스스로 피하므로 그대로 둔다.
   */
  private fun shrinkForKeyboard() {
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val adjust =
          window.attributes.softInputMode and WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST
      val keyboardHeight = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
      val keyboard =
          if (adjust == WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE) keyboardHeight else 0
      view.setPadding(0, 0, 0, keyboard)
      notifyKeyboardResize(keyboardHeight)
      insets
    }
  }

  /**
   * React Native는 자판이 열리고 닫힐 때만 알려 준다. 열린 채 높이만 바뀌면(이모지 자판 등)
   * 스스로 피하는 화면이 모르므로 자판 윗변의 자리를 따로 보낸다.
   */
  private fun notifyKeyboardResize(height: Int) {
    val previous = lastKeyboardHeight
    lastKeyboardHeight = height
    if (previous == 0 || height == 0 || previous == height) return
    val screenY = (window.decorView.height - height) / resources.displayMetrics.density
    (application as ReactApplication)
        .reactHost
        ?.currentReactContext
        ?.emitDeviceEvent("keyboardResize", screenY.toDouble())
  }
}
