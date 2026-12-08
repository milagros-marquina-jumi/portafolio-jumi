import { Component } from "react";
import logger from "../utils/logger";

class LimiteDeError extends Component {
  constructor(props) {
    super(props);
    this.state = { fallo: false };
  }

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  componentDidCatch(error) {
    logger.error(`${this.props.nombre ?? "Componente"} falló, se muestra la alternativa`, error);
    this.props.alFallar?.();
  }

  render() {
    if (this.state.fallo) return this.props.alternativa;
    return this.props.children;
  }
}

export default LimiteDeError;
