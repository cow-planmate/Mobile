package com.planmate.planmate

import android.os.Bundle
import android.view.View
import android.view.WindowManager
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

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
      val keyboard =
          if (adjust == WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
              insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
          else 0
      view.setPadding(0, 0, 0, keyboard)
      insets
    }
  }
}
