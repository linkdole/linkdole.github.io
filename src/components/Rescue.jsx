import { Component } from 'react';
import { Button } from './ui.jsx';

/** 그리다 오류가 나면 하얀 화면 대신: 한 번은 저절로 다시 그리고, 바로 또 나면 다시 열기 단추를 보인다 */
export default class Rescue extends Component {
  state = { down: false, turn: 0 };

  last = 0;

  static getDerivedStateFromError() { return { down: true }; }

  componentDidCatch(e) {
    console.error(e);
    const again = Date.now() - this.last < 10_000;
    this.last = Date.now();
    if (!again) this.setState((s) => ({ down: false, turn: s.turn + 1 }));
  }

  render() {
    if (!this.state.down) return <div key={this.state.turn} className="contents">{this.props.children}</div>;
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-3 p-6">
        <h1 className="text-xl font-bold">화면을 다시 열어 주세요</h1>
        <p>잠깐 문제가 생겼습니다. 저장된 내용은 그대로 있습니다.</p>
        <Button onClick={() => location.reload()}>다시 열기</Button>
      </main>
    );
  }
}
