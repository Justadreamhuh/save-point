const W = require('../../lib/world')
const legacy = require('../../lib/storage')
const C = require('./model')

Page({
  data: { weekdays: C.weekdays, failed: false, cells: [], notes: [], card: null },
  onLoad(options = {}) {
    if (C.valid(options.date)) this.requested = options.date
  },
  onShow() { this.refresh() },
  refresh() {
    try {
      const today = C.keyFor(new Date())
      this.days = C.indexWorld(W.open(wx, legacy))
      const selected = this.requested || this.data.selected || today
      this.requested = ''
      this.setData({failed:false, ...C.project(this.days, selected, today)})
    } catch (_) {
      this.days = null
      this.setData({failed:true, cells:[], notes:[], card:null})
    }
  },
  select(date) {
    if (this.days && C.valid(date)) this.setData(C.project(this.days, date, C.keyFor(new Date())))
  },
  choose(e) { this.select(e.currentTarget.dataset.date) },
  today() { this.select(C.keyFor(new Date())) },
  jump(month) {
    const today = C.keyFor(new Date())
    if (!this.days || !C.valid(month + '-01') || month > today.slice(0,7)) return
    this.select(C.pickDay(this.days, month, today))
  },
  pageMonth(e) { this.jump(C.shift(this.data.month, Number(e.currentTarget.dataset.delta))) },
  pickMonth(e) { this.jump(e.detail.value.slice(0,7)) }
})
