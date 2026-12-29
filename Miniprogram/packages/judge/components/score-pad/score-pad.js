Component({
  properties: {
    title: { type: String, value: '输入分数' },
    initialTick: { type: Number, value: 0 },
    minTick: { type: Number, value: 0 },
    maxTick: { type: Number, value: 100 },
    stepTick: { type: Number, value: 1 },
    scale: { type: Number, value: 10 },
    decimals: { type: Number, value: 1 },
    allowNegative: { type: Boolean, value: false }
  },

  data: {
    text: '',
    error: '',
    canSign: false
  },

  lifetimes: {
    attached() {
      this.resetFromValue()
    }
  },

  methods: {
    resetFromValue() {
      const d = this.data
      const decimals = Number(d.decimals) || 0
      const value = Number(d.initialTick) / (Number(d.scale) || 1)
      this._fresh = true
      this.setData({
        text: value.toFixed(decimals),
        error: '',
        canSign: d.allowNegative && d.decimals > 0
      })
    },

    onKey(event) {
      const key = event.currentTarget.dataset.key
      let text = this.data.text || ''
      const decimals = Number(this.data.decimals) || 0
      if (key === 'clear') {
        this._fresh = false
        this.setData({ text: '0', error: '' })
        return
      }
      if (key === 'back') {
        this._fresh = false
        if (!text || text === '0') {
          this.setData({ text: '0', error: '' })
        } else {
          const next = text.slice(0, -1)
          this.setData({ text: next || '0', error: '' })
        }
        return
      }
      if (key === 'sign') {
        if (!this.data.allowNegative) return
        this._fresh = false
        const next = text.charAt(0) === '-' ? text.slice(1) : '-' + text
        this.setData({ text: next, error: '' })
        return
      }
      if (key === 'ok') {
        this.confirm()
        return
      }
      if (key === 'cancel') {
        this.triggerEvent('cancel')
        return
      }
      if (/^[0-9]$/.test(key)) {
        if (this._fresh) {
          text = key
          this._fresh = false
        } else if (text === '0') {
          text = key
        } else {
          const digits = text.replace('-', '').replace('.', '').length
          if (digits >= 7) return
          text += key
        }
        this.setData({ text: text, error: '' })
        return
      }
      if (key === '.') {
        if (decimals <= 0) return
        if (this._fresh) {
          text = '0.'
          this._fresh = false
        } else if (text.indexOf('.') >= 0) {
          return
        } else {
          text += '.'
        }
        this.setData({ text: text, error: '' })
      }
    },

    confirm() {
      const d = this.data
      const text = String(d.text || '').trim()
      const value = Number(text)
      if (!text || text === '-' || isNaN(value)) {
        this.setData({ error: '请输入有效数字' })
        return
      }
      const scale = Number(d.scale) || 1
      const tick = Math.round(value * scale)
      if (Math.abs(value * scale - tick) > 0.000001) {
        this.setData({ error: '输入精度超过规则允许范围' })
        return
      }
      if (tick < Number(d.minTick) || tick > Number(d.maxTick)) {
        const min = Number(d.minTick) / scale
        const max = Number(d.maxTick) / scale
        this.setData({ error: '请输入 ' + min + ' 到 ' + max + ' 之间的分数' })
        return
      }
      const base = Number(d.minTick)
      const step = Number(d.stepTick) || 1
      if ((tick - base) % step !== 0) {
        this.setData({ error: '分数必须按 ' + step / scale + ' 递增' })
        return
      }
      this.triggerEvent('confirm', { tick: tick })
    }
  }
})
